-- SmartCal Initial Schema
-- Supabase (PostgreSQL) Migration

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- Updated-at trigger function
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- Enums
-- ============================================================
CREATE TYPE agent_run_status AS ENUM ('pending', 'running', 'completed', 'failed', 'cancelled');
CREATE TYPE agent_trigger_type AS ENUM ('manual', 'scheduled', 'voice', 'event');

-- ============================================================
-- Tables
-- ============================================================

-- Calendars
CREATE TABLE calendars (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    color text NOT NULL DEFAULT '#3b82f6',
    google_calendar_id text,
    is_primary boolean NOT NULL DEFAULT false,
    sync_token text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER calendars_updated_at BEFORE UPDATE ON calendars
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Events
CREATE TABLE events (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    calendar_id uuid NOT NULL REFERENCES calendars(id) ON DELETE CASCADE,
    title text NOT NULL,
    description text,
    location text,
    start_time timestamptz NOT NULL,
    end_time timestamptz NOT NULL,
    all_day boolean NOT NULL DEFAULT false,
    color text,
    recurrence_rule text,
    google_event_id text UNIQUE,
    google_etag text,
    is_deleted boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_events_time_range ON events (start_time, end_time);
CREATE INDEX idx_events_google_event_id ON events (google_event_id);
CREATE INDEX idx_events_calendar_id ON events (calendar_id);
CREATE TRIGGER events_updated_at BEFORE UPDATE ON events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Agent Definitions
CREATE TABLE agent_definitions (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    slug text NOT NULL UNIQUE,
    description text,
    system_prompt_path text,
    default_schedule text,
    is_active boolean NOT NULL DEFAULT true,
    config jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER agent_definitions_updated_at BEFORE UPDATE ON agent_definitions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Agent Runs
CREATE TABLE agent_runs (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_definition_id uuid NOT NULL REFERENCES agent_definitions(id) ON DELETE CASCADE,
    status agent_run_status NOT NULL DEFAULT 'pending',
    trigger_type agent_trigger_type NOT NULL DEFAULT 'manual',
    session_id text,
    started_at timestamptz,
    completed_at timestamptz,
    error_message text,
    input_data jsonb,
    output_data jsonb,
    tokens_used integer NOT NULL DEFAULT 0,
    cost_usd numeric(10, 6) NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_agent_runs_status ON agent_runs (status);
CREATE INDEX idx_agent_runs_definition ON agent_runs (agent_definition_id);

-- Agent Logs
CREATE TABLE agent_logs (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_run_id uuid NOT NULL REFERENCES agent_runs(id) ON DELETE CASCADE,
    level text NOT NULL DEFAULT 'info',
    message text NOT NULL,
    metadata jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_agent_logs_run ON agent_logs (agent_run_id);

-- Agent Context
CREATE TABLE agent_context (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_definition_id uuid NOT NULL REFERENCES agent_definitions(id) ON DELETE CASCADE,
    context_key text NOT NULL,
    context_value jsonb NOT NULL DEFAULT '{}',
    expires_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (agent_definition_id, context_key)
);
CREATE TRIGGER agent_context_updated_at BEFORE UPDATE ON agent_context
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Alert Rules
CREATE TABLE alert_rules (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    description text,
    condition_type text NOT NULL,
    condition_config jsonb NOT NULL DEFAULT '{}',
    notification_channels jsonb NOT NULL DEFAULT '["screen"]',
    is_active boolean NOT NULL DEFAULT true,
    cooldown_minutes integer NOT NULL DEFAULT 60,
    last_triggered_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER alert_rules_updated_at BEFORE UPDATE ON alert_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Alert History
CREATE TABLE alert_history (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    alert_rule_id uuid NOT NULL REFERENCES alert_rules(id) ON DELETE CASCADE,
    triggered_at timestamptz NOT NULL DEFAULT now(),
    condition_snapshot jsonb,
    notification_sent boolean NOT NULL DEFAULT false,
    notification_channels_used jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_alert_history_rule ON alert_history (alert_rule_id);

-- Scheduled Jobs
CREATE TABLE scheduled_jobs (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    agent_definition_id uuid REFERENCES agent_definitions(id) ON DELETE SET NULL,
    cron_expression text NOT NULL,
    description text,
    is_active boolean NOT NULL DEFAULT true,
    last_run_at timestamptz,
    next_run_at timestamptz,
    config jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER scheduled_jobs_updated_at BEFORE UPDATE ON scheduled_jobs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Home Assistant Config
CREATE TABLE ha_config (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    url text NOT NULL,
    token text NOT NULL,
    is_connected boolean NOT NULL DEFAULT false,
    last_connected_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER ha_config_updated_at BEFORE UPDATE ON ha_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Rooms
CREATE TABLE rooms (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    icon text,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER rooms_updated_at BEFORE UPDATE ON rooms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Room Entities
CREATE TABLE room_entities (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id uuid NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    entity_id text NOT NULL,
    entity_type text NOT NULL,
    display_name text NOT NULL,
    icon text,
    sort_order integer NOT NULL DEFAULT 0,
    config jsonb NOT NULL DEFAULT '{}',
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_room_entities_room ON room_entities (room_id);

-- Scenes
CREATE TABLE scenes (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    icon text,
    ha_scene_id text NOT NULL,
    room_id uuid REFERENCES rooms(id) ON DELETE SET NULL,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Goals
CREATE TABLE goals (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    title text NOT NULL,
    description text,
    target_date date,
    status text NOT NULL DEFAULT 'active',
    progress integer NOT NULL DEFAULT 0,
    category text NOT NULL DEFAULT 'general',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER goals_updated_at BEFORE UPDATE ON goals
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Workday Plans
CREATE TABLE workday_plans (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    plan_date date NOT NULL UNIQUE,
    blocks jsonb NOT NULL DEFAULT '[]',
    notes text,
    agent_run_id uuid REFERENCES agent_runs(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER workday_plans_updated_at BEFORE UPDATE ON workday_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Meal Plans
CREATE TABLE meal_plans (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    week_start date NOT NULL,
    meals jsonb NOT NULL DEFAULT '{}',
    grocery_list jsonb NOT NULL DEFAULT '[]',
    agent_run_id uuid REFERENCES agent_runs(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER meal_plans_updated_at BEFORE UPDATE ON meal_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Notifications
CREATE TABLE notifications (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    type text NOT NULL,
    title text NOT NULL,
    message text NOT NULL,
    source text NOT NULL,
    source_id uuid,
    is_read boolean NOT NULL DEFAULT false,
    action_url text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_read_created ON notifications (is_read, created_at);

-- Settings
CREATE TABLE settings (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    key text NOT NULL UNIQUE,
    value jsonb NOT NULL DEFAULT '{}',
    category text NOT NULL DEFAULT 'general',
    description text,
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER settings_updated_at BEFORE UPDATE ON settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- API Usage
CREATE TABLE api_usage (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_run_id uuid REFERENCES agent_runs(id) ON DELETE SET NULL,
    model text NOT NULL,
    input_tokens integer NOT NULL DEFAULT 0,
    output_tokens integer NOT NULL DEFAULT 0,
    cost_usd numeric(10, 6) NOT NULL DEFAULT 0,
    recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_api_usage_recorded ON api_usage (recorded_at);
CREATE INDEX idx_api_usage_run ON api_usage (agent_run_id);

-- ============================================================
-- Supabase Realtime
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE agent_runs;
ALTER PUBLICATION supabase_realtime ADD TABLE events;

-- ============================================================
-- Seed: Default calendar
-- ============================================================
INSERT INTO calendars (name, color, is_primary)
VALUES ('Personal', '#3b82f6', true);

-- Seed: Default settings
INSERT INTO settings (key, value, category, description) VALUES
    ('theme', '"dark"', 'ui', 'UI theme (dark/light)'),
    ('timezone', '"America/Chicago"', 'general', 'Default timezone'),
    ('voice_enabled', 'true', 'voice', 'Enable voice assistant'),
    ('wake_word', '"hey_jarvis"', 'voice', 'Wake word model name'),
    ('google_sync_interval', '60', 'sync', 'Google Calendar sync interval in seconds'),
    ('alert_check_interval', '30', 'alerts', 'Alert rule check interval in seconds');
