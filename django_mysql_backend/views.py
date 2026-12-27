import random
from django.db import transaction
from django.db.models import Q
from rest_framework import permissions, status, viewsets
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from .models import MenuItem, Order, OrderItem, Product, Restaurant
from .serializers import (
    MenuItemSerializer,
    OrderSerializer,
    ProductSerializer,
    RestaurantDetailSerializer,
    RestaurantSerializer,
)


class IsAdminOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        return bool(request.user and request.user.is_staff)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        if not (self.request.user and self.request.user.is_staff):
            qs = qs.filter(is_active=True)
        category = self.request.query_params.get("category")
        search = self.request.query_params.get("search")
        if category and category != "All":
            qs = qs.filter(category=category)
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(category__icontains=search)
                | Q(description__icontains=search)
            )
        return qs


class RestaurantViewSet(viewsets.ModelViewSet):
    queryset = Restaurant.objects.all()
    permission_classes = [IsAdminOrReadOnly]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return RestaurantDetailSerializer
        return RestaurantSerializer


class MenuItemViewSet(viewsets.ModelViewSet):
    queryset = MenuItem.objects.select_related("restaurant").all()
    serializer_class = MenuItemSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        qs = super().get_queryset()
        restaurant_id = self.request.query_params.get("restaurantId")
        if restaurant_id:
            qs = qs.filter(restaurant_id=restaurant_id)
        return qs


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def place_cod_order(request):
    data = request.data
    items_payload = data.get("items", [])
    if not items_payload:
        return Response({"error": "Cart is empty."}, status=status.HTTP_400_BAD_REQUEST)

    with transaction.atomic():
        subtotal = 0
        normalized = []

        for entry in items_payload:
            item_type = entry.get("itemType")
            item_id = entry.get("itemId")
            qty = int(entry.get("quantity", 1))
            if qty < 1:
                continue

            if item_type == "product":
                prod = Product.objects.select_for_update().get(pk=item_id, is_active=True)
                if prod.stock < qty:
                    return Response(
                        {"error": f"Insufficient stock for {prod.name}."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                line_total = prod.price * qty
                subtotal += line_total
                prod.stock -= qty
                prod.save(update_fields=["stock"])
                normalized.append(
                    {
                        "item_type": "product",
                        "item_id": prod.id,
                        "restaurant_name": "",
                        "name": prod.name,
                        "unit_price": prod.price,
                        "quantity": qty,
                        "line_total": line_total,
                    }
                )
            elif item_type == "menu":
                dish = MenuItem.objects.select_related("restaurant").get(
                    pk=item_id, is_available=True
                )
                line_total = dish.price * qty
                subtotal += line_total
                normalized.append(
                    {
                        "item_type": "menu",
                        "item_id": dish.id,
                        "restaurant_name": dish.restaurant.name,
                        "name": dish.name,
                        "unit_price": dish.price,
                        "quantity": qty,
                        "line_total": line_total,
                    }
                )

        delivery_fee = 0 if subtotal >= 499 else 40
        total_amount = subtotal + delivery_fee
        order_number = f"KM-{1041 + Order.objects.count()}-{random.randint(10, 99)}"

        order = Order.objects.create(
            order_number=order_number,
            customer_name=data["customerName"],
            customer_phone=data["customerPhone"],
            customer_email=data.get("customerEmail", ""),
            shipping_address=data["shippingAddress"],
            city=data["city"],
            postal_code=data["postalCode"],
            notes=data.get("notes", ""),
            payment_method="COD",
            status="Pending",
            subtotal=subtotal,
            delivery_fee=delivery_fee,
            total_amount=total_amount,
        )

        OrderItem.objects.bulk_create(
            [OrderItem(order=order, **item) for item in normalized]
        )

    return Response({"order": OrderSerializer(order).data}, status=status.HTTP_201_CREATED)
