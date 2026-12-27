from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import MenuItemViewSet, ProductViewSet, RestaurantViewSet, place_cod_order

router = DefaultRouter()
router.register(r"products", ProductViewSet, basename="product")
router.register(r"restaurants", RestaurantViewSet, basename="restaurant")
router.register(r"menu-items", MenuItemViewSet, basename="menu-item")

urlpatterns = [
    path("api/", include(router.urls)),
    path("api/orders/", place_cod_order, name="place-cod-order"),
]
