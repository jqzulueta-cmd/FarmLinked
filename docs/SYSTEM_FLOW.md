# FarmLinked — System Flow & ERD

Laravel + Inertia (React) marketplace connecting farmers to buyers, with couriers and an admin.

## Roles

| Role | How you get it | What you do |
|---|---|---|
| **buyer** | default on register | browse, cart, checkout, track, review, dispute |
| **farmer** (seller) | `seller_applications` approved by admin | list products, accept/ship orders, manage couriers, earnings |
| **courier** | `courier_applications` approved by admin, or added by a farmer (`users.courier_seller_id`) | deliver shipped orders, upload proof photo |
| **admin** | set manually | approve applications, payments, disputes, reports, reviews, users |

## ERD

```mermaid
erDiagram
    users ||--o{ seller_applications : "applies (user_id)"
    users ||--o{ courier_applications : "applies (user_id)"
    users ||--o{ products : "sells (user_id)"
    users ||--o{ cart_items : has
    users ||--o{ orders : "places (user_id)"
    users ||--o{ payouts : "seller_id"
    users ||--o{ payouts : "courier_id"
    users ||--o{ disputes : "buyer_id / seller_id"
    users ||--o{ reviews : "reviewer_id / farmer_id"
    users ||--o{ messages : "sender_id / recipient_id"
    users ||--o{ wishlists : has
    users ||--o{ follows : "user_id follows farmer_id"
    users ||--o{ reports : "reporter_id / user_id"
    users ||--o| platform_reviews : writes
    users ||--o{ login_activities : logs
    users ||--o{ courier_ratings : "buyer_id / courier_id"
    users |o--o{ users : "courier_seller_id (farmer's own couriers)"

    products ||--o{ cart_items : in
    products ||--o{ order_items : "sold as (nullable)"
    products ||--o{ wishlists : in
    products ||--o{ reviews : "about (nullable)"
    products ||--o{ reports : "about (nullable)"

    orders ||--|{ order_items : contains
    orders ||--|{ payouts : "one per seller"
    orders ||--o{ billing_logs : audit
    orders ||--o{ disputes : has
    payouts ||--o{ disputes : "per seller part"
    payouts ||--o{ billing_logs : audit
    payouts ||--o| courier_ratings : rated

    users {
        id PK
        string name
        string email
        string role "buyer|farmer|courier|admin"
        string seller_status
        string phone
        text address
        decimal address_lat_lng
        string pickup_address
        decimal pickup_lat_lng
        decimal delivery_min_kg
        decimal delivery_max_km
        id courier_seller_id FK
        timestamp suspended_at
        timestamp deactivated_at
        timestamp account_deleted_at
    }
    seller_applications {
        id PK
        id user_id FK
        string farm_name
        string farm_address
        string id_photo_path
        string status "pending|approved|rejected"
        id reviewed_by FK
    }
    courier_applications {
        id PK
        id user_id FK
        string vehicle
        string area
        string id_photo_path
        string status "pending|approved|rejected"
        id reviewed_by FK
    }
    products {
        id PK
        id user_id FK
        string name
        string category
        decimal price
        string unit
        json unit_options
        decimal stock
        decimal low_stock
        date harvest_date
        date best_before
        string status "active|hidden|..."
    }
    cart_items {
        id PK
        id user_id FK
        id product_id FK
        string unit
        int quantity
    }
    orders {
        id PK
        id user_id FK
        decimal total
        decimal delivery_fee
        string fulfillment "delivery|pickup"
        string payment_method "online|cod"
        string payment_status "unpaid|awaiting_payment|paid|refunded"
        string status "pending|processing|confirmed|shipped|cancelled"
        text address
        decimal lat_lng
    }
    order_items {
        id PK
        id order_id FK
        id product_id FK
        id seller_id FK
        string name
        string unit
        int quantity
        decimal kg
        decimal subtotal
    }
    payouts {
        id PK
        id order_id FK
        id seller_id FK
        id courier_id FK
        decimal gross
        decimal commission
        decimal net
        decimal delivery_fee
        string mode "release|collect"
        string status "awaiting_payment|holding|released|commission_due|collected|refunded"
        string fulfillment_status "pending|confirmed|shipped"
        timestamp delivered_at
        timestamp received_at
        timestamp cancel_requested_at
    }
    disputes {
        id PK
        id order_id FK
        id payout_id FK
        id buyer_id FK
        id seller_id FK
        string reason
        string status "open|escalated|resolved..."
        text seller_response
        string photo_path
    }
    billing_logs {
        id PK
        id order_id FK
        id payout_id FK
        id actor_id FK
        string event
        decimal amount
    }
    reviews {
        id PK
        id reviewer_id FK
        id farmer_id FK
        id product_id FK
        id order_id FK
        tinyint rating
        bool is_hidden
    }
    messages {
        id PK
        id sender_id FK
        id recipient_id FK
        text body
        string photo_path
        timestamp read_at
    }
    reports {
        id PK
        id reporter_id FK
        id user_id FK
        id product_id FK
        string reason
        string status
    }
    courier_ratings {
        id PK
        id payout_id FK
        id courier_id FK
        id buyer_id FK
        tinyint rating
    }
    wishlists { id user_id PK_FK
        id product_id PK_FK }
    follows { id user_id PK_FK
        id farmer_id PK_FK }
    platform_reviews { id PK
        id user_id FK
        tinyint rating }
    login_activities { id PK
        id user_id FK
        string status }
```

Support tables (no business FKs): `settings` (key/value, e.g. delivery fee), `uploads` (file blobs by disk+path), `sessions`, `cache`, `jobs`, `password_reset_tokens`.

## Key design point

**One order, many sellers.** A cart can hold products from several farmers. Checkout creates **one `orders` row** plus **one `payouts` row per seller**. Each payout is that seller's slice: money, fulfillment progress, courier, cancel request, dispute. `orders.status` is derived from its payouts (`Order::syncFulfillment`).

## Flows

### 1. Onboarding
```
Register (role=buyer) -> verify email -> onboarding (phone, address, terms)
  ├─ Sell:    /sell/apply    -> seller_applications(pending) -> admin approve -> role=farmer
  └─ Deliver: /deliver/apply -> courier_applications(pending) -> admin approve -> role=courier
Farmer can also add own couriers: /farmer/couriers -> users(role=courier, courier_seller_id=farmer)
```

### 2. Buying
```
Feed/search -> product page -> cart_items -> /checkout
  checkout.store (one DB transaction):
    orders(status=pending)
    order_items (per product, seller_id snapshot, stock decremented)
    payouts (per seller)
    billing_logs(event=order_placed)
    cart cleared
```

| payment_method | orders.payment_status | payouts.mode | payouts.status at checkout |
|---|---|---|---|
| `online` | `awaiting_payment` | `release` | `awaiting_payment` |
| `cod` | `unpaid` | `collect` | `commission_due` |

Online: buyer pays (sandbox) -> `orders.payment_status=paid`, `status=processing`, payouts -> `holding` (platform holds money). Sellers are emailed.

### 3. Fulfillment (per payout, by farmer)
```
fulfillment_status: pending -> confirmed -> shipped
   farmer can reject while pending      -> payout refunded
   "shipped" blocked if harvest not ready or a cancel request is open
   delivery orders: farmer assigns courier on ship
Courier (/courier): marks delivered (photo + note) or failed
Buyer: "Order received" -> payouts.received_at
```
`orders.status` follows: all live payouts shipped -> `shipped`; all confirmed/shipped -> `confirmed`; all refunded -> `cancelled`.

### 4. Money
```
online: awaiting_payment -> holding -> (buyer received) -> released   (seller paid net, platform keeps commission)
cod:    commission_due   -> (admin /admin/payouts/{id}/collect) -> collected (platform got its commission from seller)
any:    -> refunded (rejected / cancelled / dispute won by buyer)
```
Every money step writes `billing_logs` (append-only audit).

### 5. Cancel / dispute
```
Before any seller acts:   buyer cancels order outright (/orders/{id}/cancel)
After seller confirmed:   buyer sends cancel request -> farmer approves/declines (payouts.cancel_*)
After delivery (<=14 days, Payout::REPORT_DAYS):
   buyer opens dispute (reason, photo) -> seller responds within 48h
     -> seller agrees: resolved/refunded
     -> seller disagrees or overdue: escalated -> admin resolves (/admin/disputes)
```

### 6. Social / trust
- `reviews` (buyer rates farmer/product after order), `courier_ratings` (after received), `platform_reviews` (one per user)
- `messages` buyer <-> farmer/admin, optional photo
- `wishlists`, `follows` (follow farmer)
- `reports` (user/product) -> admin acts -> may suspend user (`users.suspended_at`)

### 7. Admin
Dashboard stats, users (revoke/suspend), seller & courier applications, payments (collect COD commission, set delivery fee), disputes, reports, reviews moderation, login activity, CSV export (orders/payouts/users).

### Scheduled
`ArchiveExpiredProducts` command: hides products past `best_before`.
