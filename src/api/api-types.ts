export interface ApiSuccess<T> {
    success: true;
    message?: string;
    data: T;
}

export interface ApiFailure {
    success: false;
    message: string;
    reason?: string;
    statusCode?: number;
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
    body?: unknown;
    authenticated?: boolean;
}

export class ApiError extends Error {
    readonly statusCode: number;
    readonly reason?: string;
    readonly details?: unknown;

    constructor (
        message: string,
        statusCode: number,
        reason?: string,
        details?: unknown,
    ) {
        super(message);
        this.name = "ApiError";
        this.statusCode = statusCode;
        this.reason = reason;
        this.details = details;
    }
}