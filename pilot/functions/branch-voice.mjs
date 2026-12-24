import {getStore} from '@netlify/blobs';
import {handleVoice} from '../voice-service.mjs';

export default (req,context)=>handleVoice(req,context,{
  env:process.env,
  store:()=>getStore({name:'kat-live-owner-test-v1',consistency:'strong'})
});
