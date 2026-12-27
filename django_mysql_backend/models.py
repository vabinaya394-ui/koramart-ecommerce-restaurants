from django.db import models
from django.utils.text import slugify


class Product(models.Model):
    name = models.CharField(max_length=140)
    slug = models.SlugField(max_length=160, unique=True, blank=True)
    category = models.CharField(max_length=80)
    description = models.TextField()
    price = models.PositiveIntegerField()
    compare_at_price = models.PositiveIntegerField(null=True, blank=True)
    stock = models.PositiveIntegerField(default=0)
    unit = models.CharField(max_length=60, default="1 unit")
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_featured = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "products"
        ordering = ["-is_featured", "-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Restaurant(models.Model):
    name = models.CharField(max_length=140)
    slug = models.SlugField(max_length=160, unique=True, blank=True)
    cuisine = models.CharField(max_length=120)
    description = models.TextField()
    address = models.CharField(max_length=240)
    delivery_time = models.CharField(max_length=60, default="25-35 min")
    opening_hours = models.CharField(max_length=80, default="11:00 AM - 10:30 PM")
    rating = models.CharField(max_length=10, default="4.6")
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_open = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "restaurants"
        ordering = ["-is_open", "name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class MenuItem(models.Model):
    DIETARY_CHOICES = [
        ("veg", "Vegetarian"),
        ("non-veg", "Non-Veg"),
        ("vegan", "Vegan"),
    ]

    restaurant = models.ForeignKey(
        Restaurant, on_delete=models.CASCADE, related_name="menu_items"
    )
    name = models.CharField(max_length=140)
    category = models.CharField(max_length=80)
    description = models.TextField()
    price = models.PositiveIntegerField()
    dietary = models.CharField(max_length=12, choices=DIETARY_CHOICES, default="veg")
    image_url = models.CharField(max_length=500, blank=True, default="")
    is_available = models.BooleanField(default=True)
    is_popular = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "menu_items"
        ordering = ["category", "-is_popular", "name"]

    def __str__(self):
        return f"{self.name} ({self.restaurant.name})"


class Order(models.Model):
    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Confirmed", "Confirmed"),
        ("Preparing", "Preparing"),
        ("Out for Delivery", "Out for Delivery"),
        ("Delivered", "Delivered"),
        ("Cancelled", "Cancelled"),
    ]

    order_number = models.CharField(max_length=40, unique=True)
    customer_name = models.CharField(max_length=120)
    customer_phone = models.CharField(max_length=20)
    customer_email = models.CharField(max_length=160, blank=True, default="")
    shipping_address = models.TextField()
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=16)
    notes = models.TextField(blank=True, default="")
    payment_method = models.CharField(max_length=20, default="COD")
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="Pending")
    subtotal = models.PositiveIntegerField()
    delivery_fee = models.PositiveIntegerField(default=0)
    total_amount = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "orders"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_number} - {self.customer_name}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    item_type = models.CharField(max_length=16)
    item_id = models.PositiveIntegerField()
    restaurant_name = models.CharField(max_length=140, blank=True, default="")
    name = models.CharField(max_length=140)
    unit_price = models.PositiveIntegerField()
    quantity = models.PositiveIntegerField()
    line_total = models.PositiveIntegerField()

    class Meta:
        db_table = "order_items"
