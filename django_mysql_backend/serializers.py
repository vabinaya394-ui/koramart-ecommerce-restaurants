from rest_framework import serializers
from .models import MenuItem, Order, OrderItem, Product, Restaurant


class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = "__all__"


class MenuItemSerializer(serializers.ModelSerializer):
    restaurant_name = serializers.ReadOnlyField(source="restaurant.name")

    class Meta:
        model = MenuItem
        fields = "__all__"


class RestaurantSerializer(serializers.ModelSerializer):
    menu_count = serializers.IntegerField(source="menu_items.count", read_only=True)

    class Meta:
        model = Restaurant
        fields = "__all__"


class RestaurantDetailSerializer(serializers.ModelSerializer):
    menu_items = MenuItemSerializer(many=True, read_only=True)

    class Meta:
        model = Restaurant
        fields = "__all__"


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = "__all__"


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = "__all__"
