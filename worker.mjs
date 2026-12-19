import {radarRequest} from "./radar-provider.mjs";
export default {fetch(request,env){return new URL(request.url).pathname==="/api/radar"?radarRequest(request,env):env.ASSETS.fetch(request);}};
