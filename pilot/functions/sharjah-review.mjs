import { review } from "./dubai-review.mjs";
export default (req,ctx)=>review(req,ctx,process.env,fetch,"sharjah");
