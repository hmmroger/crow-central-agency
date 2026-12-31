import { AsyncEntry } from "@napi-rs/keyring";
import { AppError } from "../error/app-error.js";
import { APP_ERROR_CODES } from "../error/app-error.types.js";
import type { CredentialStore } from "./credential-store.types.js";

const KEYRING_SERVICE_NAME = "crow-central-agency";

export class KeyringCredentialStore implements CredentialStore {
  public async set(key: string, value: string): Promise<void> {
    await this.withEntry(key, (entry) => entry.setPassword(value));
  }

  public async get(key: string): Promise<string | undefined> {
    const password = await this.withEntry(key, (entry) => entry.getPassword());
    return password ?? undefined;
  }

  public async delete(key: string): Promise<boolean> {
    return this.withEntry(key, (entry) => entry.deleteCredential());
  }

  private async withEntry<TResult>(key: string, operation: (entry: AsyncEntry) => Promise<TResult>): Promise<TResult> {
    try {
      return await operation(new AsyncEntry(KEYRING_SERVICE_NAME, key));
    } catch (error) {
      throw new AppError(
        "The system keyring is unavailable - unlock it and try again",
        APP_ERROR_CODES.CREDENTIAL_STORE_ERROR,
        { cause: error }
      );
    }
  }
}
