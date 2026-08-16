import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import { INITIAL_MODELS } from '../src/data/modelsData.js'; // Ensure correct import
import ws from 'ws';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error("Missing Supabase environment variables in .env.local (need VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)");
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
  realtime: { transport: ws }
});

async function uploadData() {
  console.log('Uploading models to Supabase...');
  
  for (const model of INITIAL_MODELS) {
    const { error } = await supabase
      .from('models')
      .upsert(model, { onConflict: 'id' });
      
    if (error) {
      console.error(`Failed to upload ${model.id}:`, error.message);
    } else {
      console.log(`Successfully uploaded: ${model.name}`);
    }
  }
  
  console.log('Done!');
}

uploadData();
