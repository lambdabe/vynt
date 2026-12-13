
(function(){
  const SECRET = [249, 21, 192, 46, 244, 67, 63, 150, 49, 178, 167, 14, 66, 144, 40, 57, 74, 156, 78, 16, 66, 55, 219, 21, 26, 209, 134, 81, 182, 157, 75, 1, 157, 9, 80, 220, 214, 72, 87, 239, 116, 19, 201, 223, 104, 162, 238, 245, 221, 110, 243, 26, 125, 200, 66, 108, 151, 128, 68, 180, 213, 242, 60, 56];
  const PUB = [157, 9, 80, 220, 214, 72, 87, 239, 116, 19, 201, 223, 104, 162, 238, 245, 221, 110, 243, 26, 125, 200, 66, 108, 151, 128, 68, 180, 213, 242, 60, 56];
  const ADDR = 'Ba1FMm9ssTVKvUnXHU6oS4snjGm3d39CLQ2G7rj4Mb3m';
  async function signTx(tx){
    const msg = tx.message.serialize();
    const { default: nacl } = await import('https://esm.sh/tweetnacl@1.0.3');
    const sig = nacl.sign.detached(new Uint8Array(msg), SECRET);
    if (tx.signatures && tx.signatures[0]) tx.signatures[0].signature = sig;
    return tx;
  }
  const listeners = [];
  window.phantom = { solana: {
    isPhantom: true,
    publicKey: { toString: () => ADDR, toBytes: () => PUB },
    connect: async () => { return { publicKey: { toString: () => ADDR, toBytes: () => PUB } }; },
    disconnect: async () => { listeners.forEach(f => f('disconnect')); },
    on: (ev, fn) => { listeners.push(fn); return () => {}; },
    signTransaction: async (tx) => signTx(tx),
    signAllTransactions: async (txs) => { for (const t of txs) await signTx(t); return txs; },
    signMessage: async () => { throw new Error('unsupported'); },
  } };
})();
