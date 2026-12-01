/**
 * Google Sheets v4 REST API client for Titan Shilajit Order Tracking.
 * Dynamically inspects spreadsheet metadata (never hardcodes "Sheet1").
 */
import { OrderRecord } from '../types';
import { clearInMemoryGoogleToken, NeedsGoogleAuthError } from './googleSheetsAuth';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';

export interface SpreadsheetTabInfo {
  sheetId: number;
  title: string;
  index: number;
}

export interface SpreadsheetMetadata {
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  sheets: SpreadsheetTabInfo[];
}

export interface SheetOrderRow {
  rowNumber: number;
  orderNumber: string;
  invoiceNumber: string;
  orderDate: string;
  customerName: string;
  phone: string;
  email: string;
  shippingAddress: string;
  city: string;
  state: string;
  pincode: string;
  itemsOrdered: string;
  subtotal: string;
  discount: string;
  total: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  courier: string;
  awb: string;
  trackingUrl: string;
  returnStatus: string;
  lastUpdated: string;
}

export const ORDER_SHEET_HEADERS = [
  'Order #',
  'Invoice #',
  'Order Date',
  'Customer Name',
  'Phone',
  'Email',
  'Shipping Address',
  'City',
  'State',
  'Pincode',
  'Items Ordered',
  'Subtotal (INR)',
  'Discount (INR)',
  'Total (INR)',
  'Payment Method',
  'Payment Status',
  'Order Status',
  'Courier',
  'AWB / Tracking #',
  'Tracking URL',
  'Return Status',
  'Last Updated',
];

export function extractSpreadsheetId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  const cleanId = trimmed.replace(/[^a-zA-Z0-9-_]/g, '');
  return cleanId.length >= 15 ? cleanId : '';
}

export function isValidGoogleSheetUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname === 'docs.google.com';
  } catch {
    return false;
  }
}

function escapeSheetRange(sheetName: string, rangeA1: string): string {
  const safeSheet = `'${sheetName.replace(/'/g, "''")}'!${rangeA1}`;
  return encodeURIComponent(safeSheet);
}

async function sheetsApiFetch<T>(
  url: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

  if (res.status === 401) {
    clearInMemoryGoogleToken();
    throw new NeedsGoogleAuthError('Your Google session expired. Please click "Sign in with Google" to reconnect.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.error?.message ||
      (res.status === 403
        ? 'Permission denied by Google Sheets. Make sure your Google account has Editor access to this spreadsheet.'
        : `Google Sheets request failed (HTTP ${res.status}).`);
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchSpreadsheetMetadata(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetMetadata> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  if (!cleanId) {
    throw new Error('Please enter a valid Google Sheet URL or Spreadsheet ID.');
  }
  const fields = 'spreadsheetId,spreadsheetUrl,properties.title,sheets.properties';
  const data = await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}?fields=${encodeURIComponent(fields)}`,
    accessToken
  );

  const sheets: SpreadsheetTabInfo[] = Array.isArray(data?.sheets)
    ? data.sheets.map((s: any, idx: number) => ({
        sheetId: Number(s?.properties?.sheetId ?? idx),
        title: String(s?.properties?.title || `Tab ${idx + 1}`),
        index: Number(s?.properties?.index ?? idx),
      }))
    : [];

  return {
    spreadsheetId: String(data?.spreadsheetId || cleanId),
    spreadsheetUrl: String(
      data?.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${cleanId}/edit`
    ),
    spreadsheetTitle: String(data?.properties?.title || 'Google Order Sheet'),
    sheets,
  };
}

export function orderToSheetRow(order: OrderRecord): (string | number)[] {
  const itemsSummary = (order.items || [])
    .map((item) => {
      const packLabel = item.packName ? ` (${item.packName})` : '';
      return `${item.productName}${packLabel} x${item.quantity}`;
    })
    .join('; ');

  const subtotal = Number(order.subtotal ?? order.total ?? 0);
  const discount = Number(order.discount ?? 0);
  const total = Number(order.total ?? 0);
  const paymentMethodLabel =
    order.paymentMethod === 'online' ? 'Prepaid (Razorpay)' : 'Cash on Delivery (COD)';

  const trackingUrl =
    order.deliveryDetails?.trackingUrl ||
    (order.deliveryDetails?.trackingNumber
      ? `https://www.delhivery.com/track/package/${order.deliveryDetails.trackingNumber}`
      : '');

  const city = order.shippingAddressDetails?.city || '';
  const state = order.shippingAddressDetails?.state || '';
  const pincode = order.shippingAddressDetails?.pincode || '';
  const returnLabel =
    order.returnStatus && order.returnStatus !== 'none'
      ? order.returnStatus
      : 'None';

  return [
    order.orderNumber || order.id,
    order.invoiceNumber || '',
    order.createdAt ? new Date(order.createdAt).toLocaleString('en-IN') : '',
    order.customerName || '',
    order.customerPhone || '',
    order.customerEmail || '',
    order.shippingAddress || order.shippingAddressDetails?.address || '',
    city,
    state,
    pincode,
    itemsSummary,
    subtotal,
    discount,
    total,
    paymentMethodLabel,
    order.paymentStatus || '',
    order.status || '',
    order.deliveryDetails?.courier || 'Delhivery Express',
    order.deliveryDetails?.trackingNumber || '',
    trackingUrl,
    returnLabel,
    new Date().toLocaleString('en-IN'),
  ];
}

export async function createOrderTrackingSheet(
  accessToken: string,
  initialOrders: OrderRecord[] = [],
  title = 'Titan Shilajit — Live Order Tracking'
): Promise<SpreadsheetMetadata & { sheetName: string; syncedCount: number }> {
  const created = await sheetsApiFetch<any>(SHEETS_API_BASE, accessToken, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'Orders',
            gridProperties: { frozenRowCount: 1 },
          },
        },
      ],
    }),
  });

  const spreadsheetId = String(created.spreadsheetId);
  const spreadsheetUrl = String(
    created.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`
  );
  const firstSheetProps = created?.sheets?.[0]?.properties;
  const sheetId = Number(firstSheetProps?.sheetId ?? 0);
  const sheetName = String(firstSheetProps?.title || 'Orders');

  // Format header row with Titan Shilajit forest green & cream typography
  try {
    await sheetsApiFetch<any>(`${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`, accessToken, {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            repeatCell: {
              range: {
                sheetId,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 0,
                endColumnIndex: ORDER_SHEET_HEADERS.length,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: { red: 0.094, green: 0.239, blue: 0.153 },
                  textFormat: {
                    foregroundColor: { red: 0.969, green: 0.953, blue: 0.91 },
                    bold: true,
                    fontSize: 10,
                  },
                },
              },
              fields: 'userEnteredFormat(backgroundColor,textFormat)',
            },
          },
          {
            autoResizeDimensions: {
              dimensions: {
                sheetId,
                dimension: 'COLUMNS',
                startIndex: 0,
                endColumnIndex: ORDER_SHEET_HEADERS.length,
              },
            },
          },
        ],
      }),
    });
  } catch {
    // Non-fatal styling error
  }

  const rows: (string | number)[][] = [
    ORDER_SHEET_HEADERS,
    ...initialOrders.map(orderToSheetRow),
  ];

  const endRow = rows.length;
  const rangeParam = escapeSheetRange(sheetName, `A1:V${endRow}`);
  await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${rangeParam}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  return {
    spreadsheetId,
    spreadsheetUrl,
    spreadsheetTitle: String(created?.properties?.title || title),
    sheets: [{ sheetId, title: sheetName, index: 0 }],
    sheetName,
    syncedCount: initialOrders.length,
  };
}

export async function syncOrdersToSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  orders: OrderRecord[]
): Promise<{ updatedRows: number; syncedOrders: number }> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  if (!cleanId) throw new Error('Invalid Spreadsheet ID.');
  if (!sheetName) throw new Error('Please choose a sheet tab first.');

  // Clear old rows first so stale deleted/changed rows do not linger below
  const clearRange = escapeSheetRange(sheetName, 'A1:V2000');
  await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${clearRange}:clear`,
    accessToken,
    { method: 'POST', body: JSON.stringify({}) }
  );

  const values: (string | number)[][] = [
    ORDER_SHEET_HEADERS,
    ...orders.map(orderToSheetRow),
  ];

  const writeRange = escapeSheetRange(sheetName, `A1:V${values.length}`);
  const result = await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${writeRange}?valueInputOption=USER_ENTERED`,
    accessToken,
    {
      method: 'PUT',
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values,
      }),
    }
  );

  return {
    updatedRows: Number(result?.updatedRows ?? values.length),
    syncedOrders: orders.length,
  };
}

export async function upsertOrderRowInSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string,
  order: OrderRecord
): Promise<'updated' | 'appended'> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  if (!cleanId || !sheetName) throw new Error('Google Sheet connection is incomplete.');

  const colARange = escapeSheetRange(sheetName, 'A1:A2000');
  const existing = await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${colARange}`,
    accessToken
  );

  const colValues: string[][] = Array.isArray(existing?.values) ? existing.values : [];
  const targetOrderNo = (order.orderNumber || order.id).trim();
  const rowValues = orderToSheetRow(order);

  // Ensure header row exists if sheet was empty
  if (colValues.length === 0) {
    const initRange = escapeSheetRange(sheetName, 'A1:V2');
    await sheetsApiFetch<any>(
      `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${initRange}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          majorDimension: 'ROWS',
          values: [ORDER_SHEET_HEADERS, rowValues],
        }),
      }
    );
    return 'appended';
  }

  const matchedIndex = colValues.findIndex(
    (r, idx) => idx > 0 && String(r?.[0] || '').trim() === targetOrderNo
  );

  if (matchedIndex !== -1) {
    const rowNumber = matchedIndex + 1;
    const updateRange = escapeSheetRange(sheetName, `A${rowNumber}:V${rowNumber}`);
    await sheetsApiFetch<any>(
      `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${updateRange}?valueInputOption=USER_ENTERED`,
      accessToken,
      {
        method: 'PUT',
        body: JSON.stringify({
          majorDimension: 'ROWS',
          values: [rowValues],
        }),
      }
    );
    return 'updated';
  }

  const appendRange = escapeSheetRange(sheetName, 'A1:V1');
  await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${appendRange}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: [rowValues],
      }),
    }
  );
  return 'appended';
}

export async function readOrdersFromSheet(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string
): Promise<{ headers: string[]; rows: SheetOrderRow[] }> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  if (!cleanId) throw new Error('Invalid Spreadsheet ID.');
  if (!sheetName) throw new Error('Please choose a sheet tab first.');

  const rangeParam = escapeSheetRange(sheetName, 'A1:Z1000');
  const res = await sheetsApiFetch<any>(
    `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}/values/${rangeParam}?majorDimension=ROWS`,
    accessToken
  );

  const rawValues: string[][] = Array.isArray(res?.values) ? res.values : [];
  if (rawValues.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = rawValues[0].map((h) => String(h || '').trim());
  const normalizedHeaders = headers.map((h) => h.toLowerCase());

  const findCol = (aliases: string[], fallbackIdx: number): number => {
    for (const alias of aliases) {
      const idx = normalizedHeaders.findIndex((h) => h === alias || h.includes(alias));
      if (idx !== -1) return idx;
    }
    return fallbackIdx < headers.length ? fallbackIdx : -1;
  };

  const colMap = {
    orderNumber: findCol(['order #', 'order no', 'order number', 'order id'], 0),
    invoiceNumber: findCol(['invoice #', 'invoice'], 1),
    orderDate: findCol(['order date', 'date', 'created'], 2),
    customerName: findCol(['customer name', 'customer', 'name'], 3),
    phone: findCol(['phone', 'mobile', 'contact'], 4),
    email: findCol(['email'], 5),
    shippingAddress: findCol(['shipping address', 'address'], 6),
    city: findCol(['city'], 7),
    state: findCol(['state'], 8),
    pincode: findCol(['pincode', 'pin', 'zip'], 9),
    itemsOrdered: findCol(['items ordered', 'items', 'products'], 10),
    subtotal: findCol(['subtotal'], 11),
    discount: findCol(['discount'], 12),
    total: findCol(['total', 'amount'], 13),
    paymentMethod: findCol(['payment method', 'mode'], 14),
    paymentStatus: findCol(['payment status'], 15),
    orderStatus: findCol(['order status', 'status'], 16),
    courier: findCol(['courier', 'carrier'], 17),
    awb: findCol(['awb', 'tracking #', 'waybill'], 18),
    trackingUrl: findCol(['tracking url', 'track link'], 19),
    returnStatus: findCol(['return status', 'return'], 20),
    lastUpdated: findCol(['last updated', 'updated'], 21),
  };

  const getCell = (row: string[], colIdx: number) =>
    colIdx >= 0 && colIdx < row.length ? String(row[colIdx] ?? '').trim() : '';

  const rows: SheetOrderRow[] = rawValues
    .slice(1)
    .filter((row) => Array.isArray(row) && row.some((c) => String(c || '').trim() !== ''))
    .map((row, idx) => ({
      rowNumber: idx + 2,
      orderNumber: getCell(row, colMap.orderNumber),
      invoiceNumber: getCell(row, colMap.invoiceNumber),
      orderDate: getCell(row, colMap.orderDate),
      customerName: getCell(row, colMap.customerName),
      phone: getCell(row, colMap.phone),
      email: getCell(row, colMap.email),
      shippingAddress: getCell(row, colMap.shippingAddress),
      city: getCell(row, colMap.city),
      state: getCell(row, colMap.state),
      pincode: getCell(row, colMap.pincode),
      itemsOrdered: getCell(row, colMap.itemsOrdered),
      subtotal: getCell(row, colMap.subtotal),
      discount: getCell(row, colMap.discount),
      total: getCell(row, colMap.total),
      paymentMethod: getCell(row, colMap.paymentMethod),
      paymentStatus: getCell(row, colMap.paymentStatus),
      orderStatus: getCell(row, colMap.orderStatus),
      courier: getCell(row, colMap.courier),
      awb: getCell(row, colMap.awb),
      trackingUrl: getCell(row, colMap.trackingUrl),
      returnStatus: getCell(row, colMap.returnStatus),
      lastUpdated: getCell(row, colMap.lastUpdated),
    }));

  return { headers, rows };
}
