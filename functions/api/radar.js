import { radarRequest } from "../../radar-provider.mjs";
export const onRequest = ({request,env})=>radarRequest(request,env);
