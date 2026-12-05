import type { Point } from "./incident-map";

export function androidPortal() {
  return navigator.userAgent.includes("RapidAidAndroid/2");
}

export type NativeLocation = {status: "ready"; coordinates: Point} | {status: "blocked" | "unavailable"};

export function requestAndroidLocation(): Promise<NativeLocation> {
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16)).join("-");
  return new Promise(resolve => {
    const finish = (value: NativeLocation) => {
      window.clearTimeout(timer);
      window.removeEventListener("message", receive);
      resolve(value);
    };
    function receive(event: MessageEvent) {
      if (typeof event.data !== "string") return;
      try {
        const data = JSON.parse(event.data);
        if (data.type !== "rapid-location" || data.id !== id) return;
        if (data.status === "ready" && Number.isFinite(data.latitude) && Number.isFinite(data.longitude)) {
          finish({status: "ready", coordinates: {latitude: data.latitude, longitude: data.longitude}});
        } else finish({status: data.status === "blocked" ? "blocked" : "unavailable"});
      } catch { /* Another component may also use window messages. */ }
    }
    const timer = window.setTimeout(() => finish({status: "unavailable"}), 90000);
    window.addEventListener("message", receive);
    window.location.assign(`rapidaid://location/request?id=${id}`);
  });
}
