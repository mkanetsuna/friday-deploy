// The offer and answer must both have been exchanged before this channel exists.
export function localLink(
  pc: RTCPeerConnection,
  onOpen: (link: LocalLink) => void,
) {
  if (!("BroadcastChannel" in window)) return;
  const descriptions = [pc.localDescription!, pc.remoteDescription!].sort(
    (a, b) => a.type.localeCompare(b.type),
  );
  const key = descriptions.map(
    (d) => d.sdp.match(/a=fingerprint:[^\r\n]+/)?.[0],
  );
  if (!key.every(Boolean)) return;
  const bus = new BroadcastChannel("catlink-" + key.join("-"));
  const link = new LocalLink(bus);
  let attempts = 0;
  const timer = setInterval(() => {
    if (
      pc.connectionState === "connected" ||
      pc.signalingState === "closed" ||
      ++attempts > 450
    ) {
      clearInterval(timer);
      bus.close();
      return;
    }
    bus.postMessage("hello");
  }, 400);
  bus.onmessage = (e) => {
    if (e.data !== "hello") return;
    clearInterval(timer);
    bus.postMessage("hello");
    bus.onmessage = (e) => {
      if (e.data === "bye") {
        link.close(false);
        return;
      }
      if (e.data !== "hello") link.onmessage?.(e);
    };
    onOpen(link);
  };
}
export class LocalLink {
  readyState = "open";
  onmessage: ((e: MessageEvent) => void) | null = null;
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  constructor(private bus: BroadcastChannel) {}
  send(message: string) {
    this.bus.postMessage(message);
  }
  close(notify = true) {
    if (this.readyState === "closed") return;
    this.readyState = "closed";
    if (notify) this.bus.postMessage("bye");
    this.bus.close();
    this.onclose?.();
  }
}
