// Configuración de Supabase para el backend
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

// Credenciales de Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://bsnvmbmyveqhcilebfci.supabase.co';
const supabaseKey = process.env.SUPABASE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJzbnZtYm15dmVxaGNpbGViZmNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM5MDA3MTUsImV4cCI6MjA3OTQ3NjcxNX0.iS2alg0SKvo7bKKwQDq0XiyAjvGzvWwLBCuCIMLqYQo';

// Validar que las credenciales estén configuradas
if (!supabaseUrl || !supabaseKey) {
  console.error('⚠️ ERROR: Las variables SUPABASE_URL y SUPABASE_KEY deben estar configuradas');
  console.error('📖 Crea un archivo .env en la carpeta backend con estas variables');
}

// Crear cliente de Supabase
export const supabase = createClient(supabaseUrl, supabaseKey);

// Función para verificar la conexión
export async function testConnection() {
  try {
    const { data, error } = await supabase.from('analyses').select('count').limit(1);
    if (error && !error.message.includes('relation "analyses" does not exist')) {
      console.error('Error conectando a Supabase:', error);
      return false;
    }
    console.log('✅ Conexión a Supabase establecida correctamente');
    return true;
  } catch (error) {
    console.error('Error en test de conexión:', error);
    return false;
  }
}

