import { GateEntry } from "./GateEntry";

/** Target of each gate's QR code and NFC tag, for example /g/rooh. */
export default async function GatePage({ params }: PageProps<"/g/[gate]">) {
  const { gate } = await params;
  return <GateEntry gate={gate} />;
}
