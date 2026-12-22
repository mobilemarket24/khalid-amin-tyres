// No branch input is taken from the browser.
import { serveCatalogue } from "./sharjah-stock.mjs";
export default (req,ctx)=>serveCatalogue(req,ctx,process.env,fetch,"dubai");
