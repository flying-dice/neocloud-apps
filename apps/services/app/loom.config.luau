return {
    package = { name = "services", version = "0.1.0-fleet.1" },
    neoc = {
        runtime = "0.4.0-alpha.2",
        entry = "main.luau",
        allow = { "service_manager" },
        targets = { "linux_x64" },
    },
}
