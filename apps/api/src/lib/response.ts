export function successResponse(data: any, meta?: any) {
  return {
    success: true,
    data,
    meta: meta || null,
    error: null,
    request_id: `req_${Date.now()}`
  };
}

export function errorResponse(code: string, message: string, details?: any) {
  return {
    success: false,
    data: null,
    meta: null,
    error: { code, message, details: details || null },
    request_id: `req_${Date.now()}`
  };
}
