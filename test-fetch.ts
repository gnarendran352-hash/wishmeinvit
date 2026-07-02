import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import { getTemplateByIdAdmin } from './src/lib/api';

getTemplateByIdAdmin('65ba02d8-f2b2-436d-8041-d8805a796653').then(meta => {
  if (meta) {
    console.log('Found meta:', (meta as any).template_url || (meta as any).previewUrl);
    const templateUrl = (meta as any).template_url || (meta as any).previewUrl;
    if (templateUrl) {
      fetch(templateUrl).then(r => r.json()).then(json => {
         console.log(json.width, json.height);
         console.log(json.objects?.filter((o:any)=>o.type==='image')?.map((o:any)=>({name: o.name, left: o.left, scaleX: o.scaleX})));
      });
    }
  } else {
    console.log('Not found');
  }
});
