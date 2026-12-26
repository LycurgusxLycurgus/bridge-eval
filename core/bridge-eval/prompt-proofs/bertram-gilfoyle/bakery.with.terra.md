A small bakery can start with one shared order system: a staff-facing order screen backed by a database. Staff enter orders received in person, by phone or by message. A customer-facing website can come later if order volume justifies it.

I’ll assume the bakery has one location, sells standard products and accepts custom cakes, with pickup as its initial fulfillment method. Prices, lead times and opening hours should be set by the bakery.

A successful order is one the bakery can make as agreed, for the agreed price and time, with its payment and handoff recorded accurately.

### Taking an order

Staff create an order with:

- Customer name and a phone number or other contact method.
- Products and quantities, or a clear description of a custom item.
- Pickup date and time.
- Price for each item, the total, and any deposit received.
- Relevant preparation notes, including allergy information the customer supplies.

The system calculates totals and outstanding balances. For standard items, staff select from a simple product and price list. For custom items, staff enter the description and agreed price; they confirm feasibility with the baker before accepting the order.

A requested time or item can be unavailable. Staff offer another option or leave the request unconfirmed; the system must not present an unconfirmed request as accepted. Once accepted, staff give the customer an order reference and a summary of the items, pickup time, price and payment status.

### Running the day

The main screen shows orders by pickup date and time, with the items, preparation notes and status visible. Staff can open an order to update it when the customer changes the request.

Use these order statuses:

- **Requested:** details are being checked; the bakery has not yet committed.
- **Accepted:** the bakery has agreed to make the order.
- **Ready:** the order is prepared for pickup.
- **Collected:** the customer has received it.
- **Cancelled:** the order will not be fulfilled.

Payment is tracked separately as the amount due and payments received. An order can therefore be ready while a balance remains. If an order changes or is cancelled, staff record the revised price and any refund; the system should not silently erase the payment history.

The bakery should have a clear daily view of accepted orders that still need preparation and ready orders awaiting pickup. Staff handle unusual situations—such as a customer arriving late or requesting an ingredient substitution—using the contact details and notes on the order.

### What to build

A simple web application with one database is enough for this workflow. It needs:

1. An order form, an order detail screen and a daily order list.
2. A product and price list that staff can maintain.
3. Staff sign-in, with access limited to people handling orders.
4. Automatic database backups and a practical way to restore them.
5. A printable daily preparation list and order summary, so staff can work from the same information.

Store the agreed item descriptions and prices on each order so later price-list changes do not alter existing commitments. Validate required fields and reject impossible quantities or dates. Record when an order or payment is changed and by whom, so staff can resolve disagreements.

This design does not assume that the bakery can promise an item merely because it appears on the product list. Initially, staff check capacity and ingredient availability before accepting. If the bakery later needs online ordering, delivery, integrated payments or automatic stock limits, those can be added when its actual workflow establishes the need.

### How to establish that it works

Before relying on it, a baker and an order-taking staff member should use it with real orders: take a standard order and a custom order, check feasibility, record a deposit, change an order, prepare it and record pickup. They should compare the displayed and printed details with what the customer agreed and what the kitchen needs. Also restore a backup and verify that the orders are usable.

This is a proposed design; no bakery orders or real workflow have yet been available to verify it.
