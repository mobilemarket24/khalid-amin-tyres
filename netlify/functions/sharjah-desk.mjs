import { handleDesk } from "../../src/lib/sharjah-ai/gateway.mjs";

export default function sharjahDesk(request) {
  return handleDesk(request, process.env);
}
