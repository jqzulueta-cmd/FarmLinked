# How FarmLinked works

Mermaid diagrams (GitHub, VS Code "Markdown Preview Mermaid", or https://mermaid.live render them).
Solid boxes are built. Dashed boxes are planned.

## 1. The four roles

One account has one role. Everyone signs up as a buyer; the admin account comes from `.env` (`AdminSeeder`).

```mermaid
flowchart LR
    subgraph Buyer
        B1[Browse shop, farmers, upcoming harvests]
        B2[Cart and checkout<br/>delivery or pickup]
        B3[Pay online or cash]
        B4[Track order, confirm received]
        B5[Rate seller and courier / report problem]
    end
    subgraph Seller["Seller (Farmer)"]
        S1[Apply to sell, ID reviewed by admin]
        S2[Post products or pre-orders]
        S3[Set meet-up point and delivery rules]
        S4[Accept, then mark ready or shipped]
        S5[Earnings page]
    end
    subgraph Courier
        C1[Sees deliveries given to them]
        C2[Marks delivered with photo, or failed]
    end
    subgraph Admin
        A1[Approve seller and courier applications]
        A2[See all transactions and profit 5%]
        A3[Decide disputes, suspend accounts]
    end
    S1 --> A1 --> S2
    S2 --> B1 --> B2 --> B3
    B3 -->|payment| S4
    S4 -->|delivery| C1 --> C2 --> B4
    S4 -->|pickup| B4
    B4 --> B5
    B3 -->|commission| A2
    B5 -.->|if seller disagrees| A3
    S4 --> S5
    S3 --> B2
```

## 2. Order lifecycle (online payment)

```mermaid
sequenceDiagram
    actor Buyer
    participant FL as FarmLinked
    actor Seller
    actor Admin

    Buyer->>FL: Checkout (delivery or pickup) and Pay
    FL->>FL: Billing statement: sale, 5% commission, seller net
    FL->>Seller: Seller net paid right away (nothing is held)
    FL->>Admin: Commission booked as profit
    FL-->>Seller: Notification: paid, start preparing
    Seller->>FL: Accept order
    Seller->>FL: Mark ready (pickup) or shipped (delivery)
    FL-->>Buyer: Notification: order is ready
    Buyer->>FL: I received my order
    FL-->>Buyer: You can rate the seller
    Note over Buyer,Seller: Cancel is allowed only before the seller accepts
```

## 3. Money flow and the 5% commission

```mermaid
flowchart TD
    P[Buyer pays 600] --> G{Payment gateway}
    G -->|95%| N[Seller gets 570]
    G -->|5%| C[FarmLinked profit 30]
    X[Cash order] --> K[Seller keeps 600 in cash]
    K --> O[Seller owes FarmLinked 30]
    O --> M[Admin marks commission collected]
    R[Refund] -.->|reverses| N
    R -.->|reverses| C
```

In the local demo the gateway is a mock. For launch use a provider with split payments (PayMongo or Xendit)
so FarmLinked never holds the seller's money.

## 4. Order and payout states

```mermaid
stateDiagram-v2
    [*] --> Placed
    Placed --> Paid: online payment
    Placed --> CashOrder: cash on delivery or pickup
    Paid --> Accepted: seller accepts
    CashOrder --> Accepted: seller accepts
    Accepted --> ReadyOrShipped: seller marks ready or shipped
    ReadyOrShipped --> Received: buyer confirms
    Received --> [*]
    Placed --> Cancelled: buyer cancels (before accept)
    Paid --> Cancelled: buyer cancels (before accept)
    Cancelled --> [*]: refunded, stock restored
    Accepted --> Dispute: buyer reports a problem
    ReadyOrShipped --> Dispute
    Received --> Dispute: within 14 days
    Dispute --> Refunded: seller agrees or admin decides
    Dispute --> Closed: admin rejects
```

## 5. Disputes

```mermaid
flowchart TD
    A[Buyer reports a problem<br/>reason and details] --> B{Seller response}
    B -->|Agree to refund| R[Refunded: buyer repaid,<br/>seller payment and commission reversed]
    B -->|Disagree, adds note| E[Escalated to admin]
    B -->|No answer| E2[Stays open, admin can step in]
    E --> D{Admin decision}
    E2 --> D
    D -->|Refund| R
    D -->|No refund| X[Closed, seller keeps payment]
```

## 6. Pickup

```mermaid
flowchart LR
    S[Seller sets meet-up point<br/>map pin, address, note] --> C[Checkout shows pin per seller]
    C --> O[Order page, receipt, bell show meet-up and Get directions]
    O --> R[Seller marks ready]
    R --> B[Buyer collects and confirms]
```

## 7. Couriers

Two kinds. Both sign in with a normal account whose role is `courier`.

```mermaid
flowchart TD
    subgraph Private["Private courier (one seller)"]
        P1[Seller > Delivery > Add courier<br/>name, phone, new email, password] --> P2[Account made at once, no admin]
    end
    subgraph Shared["Shared courier (any seller)"]
        H1[Buyer > Deliver as a courier<br/>ID, vehicle, area] --> H2{Admin reviews}
        H2 -->|approve| H3[Buyer account becomes courier]
        H2 -->|reject| H1
    end
    P2 --> S[Seller marks an order shipped<br/>and picks a courier]
    H3 --> S
    S --> D[Courier marks delivered with photo, or failed with reason]
    D --> B[Buyer confirms received, rates courier]
```

Sellers can edit and deactivate only their private couriers. A courier with a delivery on the way cannot be deactivated until the order is given to someone else on the Orders page.

## 8. Where it should go next

```mermaid
flowchart LR
    subgraph Built
        a1[Roles and approval]
        a2[Cart, checkout, delivery or pickup]
        a3[Payment, 5% commission, billing log]
        a4[Receipt, tracker, notifications]
        a5[Cancel, refund, disputes]
        a6[Seller earnings]
        a7[Pre-orders for upcoming harvests]
        a8[Private and shared couriers]
    end
    subgraph Next
        n1[Real gateway with split payments]:::plan
        n2[Order emails]:::plan
        n4[Live delivery tracking and rider fee]:::plan
        n5[Market prices page from real data]:::plan
        n6[Partial refunds and dispute photos]:::plan
    end
    a3 --> n1
    a4 --> n2
    a8 --> n4
    classDef plan stroke-dasharray: 5 5
```
