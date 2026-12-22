// Hands microphone sound to the page. A separate file because the server only allows scripts from our own address.
registerProcessor("tap", class extends AudioWorkletProcessor {
  process(inputs) {
    const channel = inputs[0][0];
    if (channel) this.port.postMessage(channel.slice(0));
    return true;
  }
});
