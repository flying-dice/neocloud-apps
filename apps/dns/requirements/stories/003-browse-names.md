---
type: story
importance: "Must have"
---

# Browse names

As the person who runs my home network, I want to see every name the server answers for and its address, so that I can check what my machines are called.

## Acceptance criteria

- Every name and address the server holds can be seen, sorted by name and then by address, numbers in natural order (host2 before host10), IPv4 addresses before IPv6.
- For each, the person can read the name, the address and, when the name answers for everything under it, that it does (for example "Also *.lab.home").
- A name with several addresses appears once per address. The person can tell how many names and how many addresses there are ("7 Names, 10 Addresses").
- Choosing a name shows what the server answers for it: the name and, when set, *.name, each with its address; and its other addresses, any of which can be opened from there.
- With no names, the person is told what a name is for and can add one from there.
- When the names can't be read, the person is told why and can try again without reloading.

## Related

- Design: [DNS](../designs/001-dns.md)
