-- Datos iniciales de demostración (Royal Cut Barber Studio)
INSERT INTO tenants (id, slug, name, city, plan)
VALUES
  ('t1', 'royal-cut', 'Royal Cut Barber Studio', 'Miraflores, Lima', 'PRO'),
  ('t2', 'urban-fade', 'Urban Fade Club', 'Surco, Lima', 'PRO')
ON CONFLICT (id) DO NOTHING;

INSERT INTO agent_configs (tenant_id, business_name, description, address, open_time, close_time, tone, welcome_message)
VALUES (
  't1',
  'Royal Cut Barber Studio',
  'Barbería moderna especializada en degradados, perfilado de barba con toalla caliente y productos premium.',
  'Av. José Larco 740, Miraflores, Lima',
  '09:00',
  '20:00',
  'Amigable',
  '¡Hola! Bienvenido a {{nombre_negocio}} 💈 ¿Te gustaría ver nuestros cortes y precios o agendar un turno hoy?'
)
ON CONFLICT (tenant_id) DO NOTHING;
