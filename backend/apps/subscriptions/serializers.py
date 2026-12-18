from rest_framework.serializers import ModelSerializer
from .models import Plan, Subscription


class PlanSerializer(ModelSerializer):
    class Meta:
        model = Plan
        fields = "__all__"


class SubscriptionSerializer(ModelSerializer):
    class Meta:
        model = Subscription
        fields = "__all__"