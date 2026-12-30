import { json, errResponse } from "@/lib/http";
import { adminDb } from "@/lib/firebase-admin";

export const dynamic = "force-dynamic";

const DEFAULT = {
  latestVersionCode: 0,
  latestVersionName: "",
  minSupportedVersionCode: 0,
  apkUrl: "",
  storeUrl: "",
  titleAr: "إصدار جديد متاح",
  messageAr: "",
  force: false,
};

export async function GET() {
  try {
    const snap = await adminDb().collection("releases").doc("android").get();
    if (!snap.exists) return json(DEFAULT);
    const d = snap.data() || {};
    return json({
      latestVersionCode: Number(d.latestVersionCode ?? 0),
      latestVersionName: String(d.latestVersionName ?? ""),
      minSupportedVersionCode: Number(d.minSupportedVersionCode ?? 0),
      apkUrl: String(d.apkUrl ?? ""),
      storeUrl: String(d.storeUrl ?? ""),
      titleAr: String(d.titleAr ?? "إصدار جديد متاح"),
      messageAr: String(d.messageAr ?? ""),
      force: d.force === true,
      updatedAt: d.updatedAt?.toDate?.()?.toISOString?.() ?? null,
    });
  } catch (e) {
    return errResponse(e);
  }
}
