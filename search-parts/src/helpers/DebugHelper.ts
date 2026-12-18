export class DebugHelper {

    public static isDebugMode(): boolean {
        try {
            const search = globalThis.location?.search.toLowerCase() || "";
            return search.includes("debug=true") || search.includes("pnpsearchdebug=1");
        } catch {
            return false;
        }
    }

    public static debugLog(message: string, ...args: unknown[]): void {
        if (DebugHelper.isDebugMode()) {
            console.log(message, ...args);
        }
    }
}
