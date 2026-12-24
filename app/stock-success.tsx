import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as FileSystem from "expo-file-system/legacy";
import * as Print from "expo-print";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function StockSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();

  const [isExporting, setIsExporting] = useState(false);

  // Parse transaction params
  const type = ((params.type as string) || "Sale").toLowerCase(); // 'sale' | 'refund'
  const isRefund = type === "refund";

  const transactionId =
    (params.transactionId as string) ||
    `${isRefund ? "REF" : "REC"}-${Date.now().toString().slice(-6)}`;
  const productName = (params.productName as string) || "Processed Item";
  const sku = (params.sku as string) || "N/A";
  const quantity = Number(params.quantity || 1);
  const unitPrice = Number(params.unitPrice || 0);
  const totalAmount = Number(params.totalAmount || unitPrice * quantity);
  const paymentMethod = (params.paymentMethod as string) || "Cash";
  const reason = (params.reason as string) || "";
  const customerNote =
    (params.customerNote as string) || (params.notes as string) || "";
  const dateStr = (params.date as string) || new Date().toISOString();

  const formattedDate = new Date(dateStr).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  // 1. Fetch live business profile settings
  const { data: businessData, isLoading: isLoadingBusiness } = useQuery({
    queryKey: ["business-settings"],
    queryFn: async () => {
      try {
        const res = await api.get("/api/business/settings");
        return res.data?.data || res.data?.business || res.data;
      } catch {
        const res = await api.get("/api/business");
        return res.data?.data || res.data?.business || res.data;
      }
    },
    staleTime: 1000 * 30, // 30 seconds
  });

  // 2. Resolve business details with hierarchical fallbacks
  const storeLogo = businessData?.logo || businessData?.logoUrl;

  const storeName =
    businessData?.name ||
    businessData?.businessName ||
    (user as any)?.businessName ||
    (user as any)?.storeName ||
    "Storewise Pharmacy";

  const storeAddress =
    businessData?.address ||
    (user as any)?.address ||
    "Store Address Not Specified";

  const storePhone = businessData?.phone || (user as any)?.phone || "";
  const storeEmail = businessData?.email || user?.email || "";

  // Dynamic currency symbol (defaults to ₦)
  const currencySymbol = businessData?.currency?.includes("$") ? "$" : "₦";

  // Generate and Download / Print PDF Receipt
  const handlePrintReceipt = async () => {
    try {
      setIsExporting(true);

      const docTitle = isRefund
        ? "REFUND RECEIPT / CREDIT NOTE"
        : "SALES RECEIPT";
      const totalLabel = isRefund ? "TOTAL REFUNDED" : "TOTAL PAID";

      const htmlContent = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8" />
            <title>${docTitle} ${transactionId}</title>
            <style>
              body {
                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
                color: #1800ad;
                padding: 24px;
                max-width: 440px;
                margin: 0 auto;
              }
              .store-header {
                text-align: center;
                border-bottom: 2px dashed #CBD5E1;
                padding-bottom: 16px;
                margin-bottom: 16px;
              }
              .store-logo {
                width: 64px;
                height: 64px;
                object-fit: contain;
                margin: 0 auto 10px auto;
                display: block;
                border-radius: 8px;
              }
              .store-name {
                font-size: 20px;
                font-weight: 800;
                margin: 0;
                color: #1800ad;
              }
              .doc-badge {
                display: inline-block;
                margin-top: 8px;
                padding: 4px 10px;
                background: ${isRefund ? "#FEE2E2" : "#EFF6FF"};
                color: ${isRefund ? "#DC2626" : "#1E40AF"};
                border-radius: 4px;
                font-weight: 800;
                font-size: 11px;
                letter-spacing: 0.5px;
              }
              .store-sub {
                font-size: 11px;
                color: #64748B;
                margin-top: 4px;
              }
              .meta-row {
                display: flex;
                justify-content: space-between;
                font-size: 12px;
                margin-bottom: 6px;
              }
              .meta-label {
                color: #64748B;
              }
              .meta-val {
                font-weight: 700;
              }
              .items-table {
                width: 100%;
                border-collapse: collapse;
                margin-top: 16px;
                margin-bottom: 16px;
              }
              .items-table th {
                border-bottom: 1px solid #1800ad;
                font-size: 11px;
                text-align: left;
                padding: 6px 0;
                color: #1800ad;
              }
              .items-table td {
                padding: 8px 0;
                border-bottom: 1px dashed #E2E8F0;
                font-size: 12px;
              }
              .text-right {
                text-align: right;
              }
              .text-center {
                text-align: center;
              }
              .total-box {
                border-top: 2px solid #1800ad;
                padding-top: 10px;
                margin-top: 10px;
              }
              .total-row {
                display: flex;
                justify-content: space-between;
                font-size: 16px;
                font-weight: 800;
                color: ${isRefund ? "#DC2626" : "#1800ad"};
              }
              .reason-box {
                background: #F8FAFC;
                border: 1px solid #E2E8F0;
                border-radius: 6px;
                padding: 8px 10px;
                margin-top: 12px;
                font-size: 11px;
              }
              .footer {
                text-align: center;
                font-size: 11px;
                color: #94A3B8;
                margin-top: 24px;
                border-top: 1px dashed #CBD5E1;
                padding-top: 14px;
              }
            </style>
          </head>
          <body>
            <div class="store-header">
              ${
                storeLogo
                  ? `<img src="${storeLogo}" class="store-logo" alt="Logo" />`
                  : ""
              }
              <h1 class="store-name">${storeName}</h1>
              ${storeAddress ? `<div class="store-sub">${storeAddress}</div>` : ""}
              ${storePhone ? `<div class="store-sub">Tel: ${storePhone}</div>` : ""}
              ${storeEmail ? `<div class="store-sub">Email: ${storeEmail}</div>` : ""}
              <div class="doc-badge">${docTitle}</div>
            </div>

            <div class="meta-row">
              <span class="meta-label">Reference #:</span>
              <span class="meta-val">${transactionId}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">Date & Time:</span>
              <span class="meta-val">${formattedDate}</span>
            </div>
            <div class="meta-row">
              <span class="meta-label">${isRefund ? "Refund Mode:" : "Payment Mode:"}</span>
              <span class="meta-val">${paymentMethod}</span>
            </div>

            <table class="items-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th class="text-center">${isRefund ? "Qty Returned" : "Qty"}</th>
                  <th class="text-right">Unit Price</th>
                  <th class="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>${productName}</strong><br/>
                    <small style="color: #64748B;">SKU: ${sku}</small>
                  </td>
                  <td class="text-center">${quantity}</td>
                  <td class="text-right">${currencySymbol}${unitPrice.toLocaleString()}</td>
                  <td class="text-right">${isRefund ? "-" : ""}${currencySymbol}${totalAmount.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>

            <div class="total-box">
              <div class="total-row">
                <span>${totalLabel}</span>
                <span>${isRefund ? "-" : ""}${currencySymbol}${totalAmount.toLocaleString()}</span>
              </div>
            </div>

            ${
              reason
                ? `<div class="reason-box"><strong>Reason for Return:</strong> ${reason}</div>`
                : ""
            }
            ${
              customerNote
                ? `<div class="reason-box" style="margin-top: 6px;"><strong>Notes:</strong> ${customerNote}</div>`
                : ""
            }

            <div class="footer">
              ${
                isRefund
                  ? "Stock inventory has been replenished accordingly."
                  : "Thank you for your patronage!"
              }
            </div>
          </body>
        </html>
      `;

      // 1. Generate Base64 PDF
      const { base64 } = await Print.printToFileAsync({
        html: htmlContent,
        base64: true,
      });

      if (!base64) {
        throw new Error("Could not generate receipt PDF");
      }

      // 2. Write file directly into Document Directory
      const filename = `${isRefund ? "Refund" : "Receipt"}_${transactionId}.pdf`;
      const targetUri = `${FileSystem.documentDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(targetUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // 3. Trigger native file download/share sheet
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(targetUri, {
          mimeType: "application/pdf",
          dialogTitle: `Download ${isRefund ? "Refund Note" : "Receipt"} (${transactionId})`,
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert("File Ready", `Saved at: ${targetUri}`);
      }
    } catch (err: any) {
      console.error("Receipt print error:", err);
      Alert.alert(
        "Export Failed",
        err.message || "Could not export receipt PDF.",
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Badge */}
        <View style={styles.successBadgeBox}>
          <View
            style={[
              styles.successIconCircle,
              isRefund && {
                backgroundColor: "#DC2626",
                shadowColor: "#DC2626",
              },
            ]}
          >
            <MaterialCommunityIcons
              name={isRefund ? "keyboard-return" : "check"}
              size={36}
              color="#FFFFFF"
            />
          </View>
          <Text style={styles.successTitle}>
            {isRefund ? "Refund Processed!" : "Transaction Complete!"}
          </Text>
          <Text style={styles.successSubtitle}>
            {isRefund
              ? `+${quantity} unit(s) returned to stock. Inventory updated.`
              : "Sale logged and inventory adjusted in real time."}
          </Text>
        </View>

        {/* Paper Receipt Card */}
        <View style={styles.receiptCard}>
          {/* Dynamic Store Branding Header with Logo Top-Center */}
          <View style={styles.receiptStoreHeader}>
            {isLoadingBusiness && !storeName ? (
              <ActivityIndicator size="small" color="#1800ad" />
            ) : (
              <>
                {storeLogo ? (
                  <View style={styles.logoContainer}>
                    <Image
                      source={{ uri: storeLogo }}
                      style={styles.logoImage}
                      resizeMode="contain"
                    />
                  </View>
                ) : null}

                <Text style={styles.receiptStoreName}>{storeName}</Text>
                {storeAddress ? (
                  <Text style={styles.receiptStoreMeta}>{storeAddress}</Text>
                ) : null}
                {storePhone ? (
                  <Text style={styles.receiptStoreMeta}>Tel: {storePhone}</Text>
                ) : null}
                {storeEmail ? (
                  <Text style={styles.receiptStoreMeta}>{storeEmail}</Text>
                ) : null}
              </>
            )}

            <View
              style={[
                styles.docTypeBadge,
                isRefund ? styles.docTypeBadgeRefund : styles.docTypeBadgeSale,
              ]}
            >
              <Text
                style={[
                  styles.docTypeBadgeText,
                  isRefund && { color: "#DC2626" },
                ]}
              >
                {isRefund ? "REFUND CREDIT NOTE" : "SALES RECEIPT"}
              </Text>
            </View>
          </View>

          <View style={styles.dashedDivider} />

          {/* Reference Details */}
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Reference #</Text>
            <Text style={styles.metaVal}>{transactionId}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Date & Time</Text>
            <Text style={styles.metaVal}>{formattedDate}</Text>
          </View>
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>
              {isRefund ? "Refund Mode" : "Payment"}
            </Text>
            <View
              style={[
                styles.paymentPill,
                isRefund && { backgroundColor: "#FEE2E2" },
              ]}
            >
              <Text
                style={[
                  styles.paymentPillText,
                  isRefund && { color: "#DC2626" },
                ]}
              >
                {paymentMethod}
              </Text>
            </View>
          </View>

          {isRefund && reason ? (
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Reason</Text>
              <Text style={[styles.metaVal, { color: "#475569" }]}>
                {reason}
              </Text>
            </View>
          ) : null}

          <View style={styles.dashedDivider} />

          {/* Purchased / Returned Items */}
          <View style={styles.itemRow}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={styles.itemName}>{productName}</Text>
              <Text style={styles.itemSku}>
                {quantity} {isRefund ? "returned" : "sold"} × {currencySymbol}
                {unitPrice.toLocaleString()} • SKU: {sku}
              </Text>
            </View>
            <Text style={[styles.itemPrice, isRefund && { color: "#DC2626" }]}>
              {isRefund ? "-" : ""}
              {currencySymbol}
              {totalAmount.toLocaleString()}
            </Text>
          </View>

          {customerNote ? (
            <View style={styles.noteBox}>
              <Text style={styles.noteText}>Note: {customerNote}</Text>
            </View>
          ) : null}

          <View style={styles.solidDivider} />

          {/* Total Row */}
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>
              {isRefund ? "TOTAL REFUNDED" : "TOTAL PAID"}
            </Text>
            <Text style={[styles.totalVal, isRefund && { color: "#DC2626" }]}>
              {isRefund ? "-" : ""}
              {currencySymbol}
              {totalAmount.toLocaleString()}
            </Text>
          </View>

          {/* Barcode & Footer Mock */}
          <View style={styles.receiptFooter}>
            <MaterialCommunityIcons name="barcode" size={54} color="#1800ad" />
            <Text style={styles.footerThanks}>
              {isRefund
                ? "Stock levels replenished in inventory"
                : "Thank you for your purchase!"}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={[styles.primaryBtn, isExporting && styles.btnDisabled]}
            onPress={handlePrintReceipt}
            disabled={isExporting}
            activeOpacity={0.85}
          >
            {isExporting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather
                  name="printer"
                  size={18}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.primaryBtnText}>
                  Print / Share {isRefund ? "Refund Note" : "Receipt"} (PDF)
                </Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            activeOpacity={0.8}
            onPress={() =>
              router.replace(
                isRefund ? ("/refund-entry" as any) : ("/sales-entry" as any),
              )
            }
          >
            <Ionicons
              name={isRefund ? "arrow-undo-outline" : "cart-outline"}
              size={18}
              color="#1800ad"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.secondaryBtnText}>
              {isRefund ? "Process Another Refund" : "Record Another Sale"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.textLinkBtn}
            activeOpacity={0.7}
            onPress={() => router.replace("/(tabs)" as any)}
          >
            <Text style={styles.textLinkText}>Go to Home Dashboard</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F8FAFC" },
  scrollContent: { padding: 20, paddingBottom: 40, alignItems: "center" },
  successBadgeBox: { alignItems: "center", marginTop: 10, marginBottom: 20 },
  successIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#16A34A",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#16A34A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  successTitle: { fontSize: 22, fontWeight: "800", color: "#1800ad" },
  successSubtitle: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    textAlign: "center",
  },
  receiptCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: "#E2E8F0",
    padding: 20,
    shadowColor: "#1800ad",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 24,
  },
  receiptStoreHeader: { alignItems: "center", marginBottom: 12 },
  logoContainer: {
    width: 60,
    height: 60,
    marginBottom: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  logoImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  receiptStoreName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1800ad",
    textAlign: "center",
  },
  receiptStoreMeta: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    textAlign: "center",
  },
  docTypeBadge: {
    marginTop: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  docTypeBadgeSale: { backgroundColor: "#EFF6FF" },
  docTypeBadgeRefund: { backgroundColor: "#FEE2E2" },
  docTypeBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#1E40AF",
    letterSpacing: 0.5,
  },
  dashedDivider: {
    borderBottomWidth: 1.2,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    marginVertical: 12,
  },
  solidDivider: {
    borderBottomWidth: 1.5,
    borderColor: "#1800ad",
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  metaLabel: { fontSize: 12, color: "#64748B", fontWeight: "500" },
  metaVal: { fontSize: 13, fontWeight: "700", color: "#1800ad" },
  paymentPill: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paymentPillText: { fontSize: 11, fontWeight: "700", color: "#1E40AF" },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  itemName: { fontSize: 14, fontWeight: "700", color: "#1800ad" },
  itemSku: { fontSize: 12, color: "#64748B", marginTop: 2 },
  itemPrice: { fontSize: 15, fontWeight: "800", color: "#1800ad" },
  noteBox: {
    backgroundColor: "#F8FAFC",
    padding: 8,
    borderRadius: 6,
    marginTop: 6,
  },
  noteText: { fontSize: 11, color: "#64748B", fontStyle: "italic" },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 4,
  },
  totalLabel: { fontSize: 15, fontWeight: "800", color: "#1800ad" },
  totalVal: { fontSize: 20, fontWeight: "800", color: "#1800ad" },
  receiptFooter: { alignItems: "center", marginTop: 16 },
  footerThanks: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 4,
    fontWeight: "600",
  },
  actionContainer: { width: "100%", gap: 12 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1800ad",
    height: 50,
    borderRadius: 10,
    width: "100%",
  },
  btnDisabled: { opacity: 0.6 },
  primaryBtnText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.2,
    borderColor: "#1800ad",
    height: 50,
    borderRadius: 10,
    width: "100%",
  },
  secondaryBtnText: { color: "#1800ad", fontSize: 14, fontWeight: "700" },
  textLinkBtn: { alignItems: "center", paddingVertical: 8 },
  textLinkText: { fontSize: 13, color: "#64748B", fontWeight: "600" },
});
