import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { createClient } from '@supabase/supabase-js';
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
supabase.from('templates').select('*').eq('id', '96c8e4f8-dcf2-4628-96f9-e504e873149f').single().then(async ({ data }) => {
  if (data) {
    console.log('Template URL:', data.template_url);
    const res = await fetch(data.template_url);
    const json = await res.json();
    console.log('Canvas Size:', json.width, 'x', json.height);
    console.log('Objects:', json.objects.filter((o: any) => o.type === 'image').map((b: any) => ({
      name: b.name, 
      left: b.left, 
      top: b.top, 
      w: b.width, 
      h: b.height, 
      scaleX: b.scaleX, 
      scaleY: b.scaleY,
      coveredW: b.width * (b.scaleX || 1),
      coveredH: b.height * (b.scaleY || 1)
    })));
  } else {
    console.log('No data');
  }
}).catch(console.error);
