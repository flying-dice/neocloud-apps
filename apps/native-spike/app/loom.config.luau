return {
	package = { name = "native-spike", version = "0.0.0-dev" },
	neoc = {
		runtime = "0.4.0-alpha.2",
		entry = "main.luau",
		allow = { "sysinfo", "service_manager", "portable_pty", "bollard", "keyring", "agent_client_protocol" },
		targets = { "linux_x64" },
	},
}
