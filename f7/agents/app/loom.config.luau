return {
	package = { name = "agents", version = "0.1.0-preview.1" },
	neoc = {
		runtime = "0.4.0-alpha.2",
		entry = "main.luau",
		allow = { "bollard", "agent_client_protocol" },
		targets = { "linux_x64" },
	},
}
