return {
	package = { name = "keychain", version = "0.1.0-preview.1" },
	neoc = {
		runtime = "0.4.0-alpha.2",
		entry = "main.luau",
		allow = { "keyring" },
		targets = { "linux_x64" },
	},
}
