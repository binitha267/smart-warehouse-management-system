#!/usr/bin/env bash
# Demonstrates that concurrent stock reservations cannot oversell inventory.
#
# Warehouse A (warehouse_id=1) starts with 10 Laptops (product_id=1).
# This fires two reservation requests for 5 laptops each AT THE SAME TIME.
# Without locking you'd risk "10 - 5 - 5 = 5" (a lost update). With the
# SELECT ... FOR UPDATE transaction in inventory.service.ts, the second
# request blocks until the first commits, so the result is always correct:
# both succeed and reserved_quantity ends at exactly 10.
#
# Try it again after editing the quantities to 6 + 6: the second request
# should now fail with "Insufficient stock" instead of allowing reserved
# stock to exceed what's on hand.

INVENTORY_URL="http://localhost:4001"

echo "Stock before:"
curl -s "$INVENTORY_URL/inventory/warehouse/1" | grep -o '"sku":"LAP-001"[^}]*}'

echo -e "\nFiring two concurrent reservation requests for 5 laptops each..."
curl -s -X POST "$INVENTORY_URL/internal/reserve" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"warehouseId":1,"quantity":5}]}' &

curl -s -X POST "$INVENTORY_URL/internal/reserve" \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":1,"warehouseId":1,"quantity":5}]}' &

wait

echo -e "\nStock after (reserved_quantity should be 10, quantity unchanged until /internal/confirm is called):"
curl -s "$INVENTORY_URL/inventory/warehouse/1" | grep -o '"sku":"LAP-001"[^}]*}'
