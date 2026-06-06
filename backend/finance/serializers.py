from rest_framework import serializers
from .models import Transaction, Budget


class TransactionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Transaction
        fields = (
            "id", "date", "description", "amount", "transaction_type",
            "category", "merchant", "notes", "created_at",
        )
        read_only_fields = ("id", "created_at")

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class BudgetSerializer(serializers.ModelSerializer):
    spent_this_month = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = ("id", "category", "monthly_limit", "is_active", "spent_this_month", "created_at")
        read_only_fields = ("id", "created_at")

    def get_spent_this_month(self, obj):
        from django.utils import timezone
        from django.db.models import Sum
        now = timezone.now()
        total = Transaction.objects.filter(
            user=obj.user,
            category__iexact=obj.category,
            transaction_type="debit",
            date__year=now.year,
            date__month=now.month,
        ).aggregate(total=Sum("amount"))["total"]
        return float(total or 0)

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class TransactionUploadSerializer(serializers.Serializer):
    file = serializers.FileField()
