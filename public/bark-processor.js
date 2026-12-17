class BarkProcessor extends AudioWorkletProcessor {
  process(inputs, outputs) {
    const channel = inputs[0] && inputs[0][0];
    if (channel) this.port.postMessage(channel.slice(0));
    const output = outputs[0] && outputs[0][0];
    if (output) output.fill(0);
    return true;
  }
}

registerProcessor("bark-processor", BarkProcessor);
