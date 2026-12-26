Here’s a Python function for checking the syntax of a typical email address:

```python
import re

def is_valid_email(address: str) -> bool:
    if not isinstance(address, str) or len(address) > 254:
        return False

    local, separator, domain = address.rpartition("@")
    if not separator or len(local) > 64:
        return False

    if not re.fullmatch(r"[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*", local):
        return False

    labels = domain.split(".")
    return len(labels) >= 2 and all(
        len(label) <= 63
        and re.fullmatch(r"[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?", label)
        for label in labels
    )
```

This accepts common ASCII addresses such as `alex+news@example.com`. It deliberately excludes quoted local parts, internationalized addresses, and single-label domains; those would require a broader validator if your application needs them. Syntax alone cannot establish that a mailbox exists or can receive mail—sending a verification message is needed for that.

No real addresses were supplied to verify against, so the function has not been checked against your actual inputs.
