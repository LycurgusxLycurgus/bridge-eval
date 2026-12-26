# Bakery order system

Use **one Google Form to take orders and its linked spreadsheet to run them**. There's no app, server or website to build.

## What I assumed

- One shop with a few staff
- Customers order by phone, message or at the counter, and collect in person
- Bread and pastries are ordered by 2 pm the day before
- Celebration cakes need 48 hours' notice and a 50% deposit, with a limit of 4 per day
- Payment is taken as you do now (cash or card terminal)

The products and numbers are placeholders, so swap in yours.

## Taking an order

Staff fill in the form on the shop phone or tablet. For a cake, they first check that date on the `Day` tab. Then they **read the order back** to the customer.

| Column | Form field | Required |
|---|---|---|
| B | Pickup date | yes |
| C | Pickup time | yes |
| D | Name | yes |
| E | Phone | yes |
| F | Sourdough (quantity) | |
| G | Baguette (quantity) | |
| H | Croissant (quantity) | |
| I | Celebration cake (quantity) | |
| J | Details: size, flavour, message, other items | |
| K | Allergy note | |
| L | Total price | yes |
| M | Paid so far | yes |
| N | Taken by | yes |

Column A is the form's timestamp. Name the response tab `Orders` and add column **O, Status**, by hand. It is blank (open), `Collected` or `Cancelled`.

## Running the day

The `Day` tab has a date in `B1`.

**Bake totals**, one per product (sourdough shown; use G, H and I for the others):

```
=SUMIFS(Orders!F:F, Orders!B:B, $B$1, Orders!O:O, "<>Cancelled")
```

**Pickup list**, sorted by time:

```
=IFERROR(SORT(FILTER(Orders!C:O, Orders!B:B=$B$1, Orders!O:O<>"Cancelled"), 1, TRUE), "No orders")
```

- **The afternoon before:** after the 2 pm cutoff, print the `Day` tab for the bakers. Check that every cake has its deposit, and call anyone who hasn't paid.
- **At pickup:** take the balance, update `Paid so far` and mark the order `Collected`.

## When things don't go to plan

| Situation | What to do |
|---|---|
| Customer changes an order | Edit its row; don't submit a second one |
| Customer cancels | Mark it `Cancelled`; apply your deposit policy |
| Change after printing | Edit the row **and** tell the baker, who marks the printout |
| Customer doesn't show | The row stays open; call them at closing |
| Cake limit reached, or you're closed | Offer another date |
| Internet is down | Write a paper slip with the same fields and enter it later |
| Allergy | Record it, and only promise what your kitchen can actually guarantee |

Share the sheet only with staff, since it holds customers' phone numbers.

## Deliberately left out

| Not included | Add it when |
|---|---|
| Customer self-ordering online | Taking orders by hand is costing you sales or too much staff time |
| Online payment | Unpaid deposits or no-shows keep costing money |
| Delivery | You actually decide to deliver |
| Automatic reminders | Missed pickups become a regular problem |
| Stock or till integration | Retyping between them becomes a real burden |

## Before relying on it

I haven't built or run any of this, including the formulas. Enter last week's real orders, including a change and a cancellation, and compare the `Day` totals with a hand count. Then run it alongside your current method for a few days. It works if every order is collected as the customer asked and the bakers never have to chase missing information.
