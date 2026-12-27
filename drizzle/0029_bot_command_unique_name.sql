-- Unique command name per installation (race-safe 409 on create)
CREATE UNIQUE INDEX IF NOT EXISTS "bot_custom_command_install_name_uidx"
  ON "bot_custom_command" ("installation_id", "name");
