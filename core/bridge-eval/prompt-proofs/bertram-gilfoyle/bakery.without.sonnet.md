# Bakery order system

**What I assumed:** one shop, a few staff, pickup only, and orders arriving online, by phone and at the counter. Walk-in sales of what's on the shelf stay on your till.

**The core idea:** every order, however it arrives, goes into **one list**, and the system won't accept more than you can bake.

## How customers order

| Type | Examples | Notice | Payment |
|---|---|---|---|
| **Standard pre-order** | bread, pastries, boxes, stock cakes | by 2 pm the day before | in full |
| **Custom cake** | birthdays, weddings | 7 days (weddings 30) | 50% deposit, balance 3 days before pickup |

- **Online:** choose items, choose a pickup day and 30-minute slot, enter name and mobile number, pay. No account needed.
- **Phone or counter:** staff enter it on a tablet using the same form, then take payment or send a payment link.
- **Custom cake:** the customer sends date, servings, flavor, design notes, photo and allergies. You reply with a quote, and the order is confirmed only when the deposit is paid. Unpaid quotes expire after 48 hours.

## Capacity rules

- Each product has a **daily limit** (for example, 40 sourdough).
- Custom cakes use **decorating points**: simple 1, detailed 2, tiered 4, with 8 points a day.
- Stock is held for 10 minutes during checkout, so two people can't buy the last loaf.
- You can close a date or mark an item sold out with one tap.
- Staff can override a limit, and the override is recorded.

## Order stages

`Quote requested → Awaiting payment → Confirmed → In production → Ready → Collected`

An order can also end as **Cancelled** or **No-show**.

## Staff screens

1. **Today:** pickups by time, with paid or balance due
2. **Bake sheet:** tomorrow's totals by product, printed after the 2 pm cutoff
3. **Cake board:** custom orders by date, with photos and notes
4. **New order:** quick entry for phone and counter
5. **Settings:** menu, prices, limits, closed days

## Policies

- **Changes and cancellations:** free until 48 hours ahead for standard orders and 7 days ahead for custom. After that, the payment or deposit is kept.
- **Messages:** confirmation on payment, reminder the day before, and notice when a custom order is ready.
- **Allergies:** shown prominently on the order and bake sheet, with a clear statement of what your kitchen can't guarantee.
- **Internet outage:** the bake sheet is already printed, and phone orders go on a paper slip to be entered later.

## What to build it with

**Don't write custom software at first.** Use an off-the-shelf online ordering service connected to your card reader, such as Square, plus an inquiry form for custom cakes. Check that the plan you choose handles lead times, pickup slots and daily item limits. Decorating points will probably need a shared calendar you update by hand.

Build your own only if those limits cause real trouble. It would be a small web app with a hosted database and a payment provider, so card details never touch your system. The main records would be `customer`, `product`, `order`, `order_item`, `payment` and `daily_capacity`.

## Rollout

1. Enter your menu, prices and limits.
2. Use it for phone and counter orders only.
3. Open online standard orders.
4. Add custom cake requests.

The numbers above are starting guesses, so change them to match your ovens and staff. If you offer delivery or have more than one shop, the design needs to change.
