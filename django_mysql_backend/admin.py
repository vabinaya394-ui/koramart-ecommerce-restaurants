from django.contrib import admin
from .models import MenuItem, Order, OrderItem, Product, Restaurant


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "stock", "is_featured", "is_active")
    list_filter = ("category", "is_featured", "is_active")
    search_fields = ("name", "category", "description")


class MenuItemInline(admin.TabularInline):
    model = MenuItem
    extra = 1


@admin.register(Restaurant)
class RestaurantAdmin(admin.ModelAdmin):
    list_display = ("name", "cuisine", "delivery_time", "rating", "is_open")
    list_filter = ("cuisine", "is_open")
    search_fields = ("name", "cuisine", "address")
    inlines = [MenuItemInline]


@admin.register(MenuItem)
class MenuItemAdmin(admin.ModelAdmin):
    list_display = ("name", "restaurant", "category", "dietary", "price", "is_available")
    list_filter = ("restaurant", "category", "dietary", "is_available")
    search_fields = ("name", "description")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("item_type", "name", "restaurant_name", "unit_price", "quantity", "line_total")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "customer_name", "customer_phone", "status", "total_amount", "created_at")
    list_filter = ("status", "payment_method")
    search_fields = ("order_number", "customer_name", "customer_phone")
    inlines = [OrderItemInline]
