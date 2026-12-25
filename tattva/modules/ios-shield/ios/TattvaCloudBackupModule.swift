import CloudKit
import ExpoModulesCore
import Foundation

/// Native module `TattvaCloudBackup`: one opaque blob in the user's private CloudKit database.
///
/// The blob is encrypted in JS (BackupCodec) before it gets here. This file stores the string's
/// bytes exactly as received and returns exactly the same string, so it never needs to understand
/// the encoding. Nothing in this file logs, and error messages never include blob content.
///
/// The container is `CKContainer.default()`, which CloudKit resolves from the app's iCloud
/// entitlement (`iCloud.<bundle id>` in app.config.ts), so no identifier is written here.
///
/// Rejection codes: `E_INVALID_BLOB`, `E_CLOUD_UNAVAILABLE`, `E_CLOUD_NETWORK`, `E_CLOUD_QUOTA`,
/// `E_CLOUD_CORRUPT`, `E_CLOUD_FAILED`.
public final class TattvaCloudBackupModule: Module {
  private static let recordType = "TattvaBackup"
  private static let recordName = "tattva-backup-v1"
  private static let blobField = "blob"

  public func definition() -> ModuleDefinition {
    Name("TattvaCloudBackup")

    AsyncFunction("isAvailable") { (promise: Promise) in
      Task {
        do {
          let status = try await CKContainer.default().accountStatus()
          promise.resolve(status == .available)
        } catch {
          promise.resolve(false)
        }
      }
    }

    AsyncFunction("upload") { (base64Blob: String, promise: Promise) in
      Task {
        do {
          try await TattvaCloudBackupModule.upload(base64Blob)
          promise.resolve()
        } catch {
          TattvaCloudBackupModule.reject(promise, error)
        }
      }
    }

    AsyncFunction("download") { (promise: Promise) in
      Task {
        do {
          if let blob = try await TattvaCloudBackupModule.download() {
            promise.resolve(blob)
          } else {
            promise.resolve()
          }
        } catch {
          TattvaCloudBackupModule.reject(promise, error)
        }
      }
    }

    AsyncFunction("remove") { (promise: Promise) in
      Task {
        do {
          try await TattvaCloudBackupModule.remove()
          promise.resolve()
        } catch {
          TattvaCloudBackupModule.reject(promise, error)
        }
      }
    }
  }

  // MARK: - CloudKit

  private static var database: CKDatabase {
    return CKContainer.default().privateCloudDatabase
  }

  private static var recordID: CKRecord.ID {
    return CKRecord.ID(recordName: recordName)
  }

  private static func upload(_ blob: String) async throws {
    guard !blob.isEmpty, let data = blob.data(using: .utf8) else {
      throw TattvaCloudBackupFailure.invalidBlob
    }

    // A CKAsset is uploaded from a file, so the (already encrypted) bytes are staged in the temp
    // directory and removed as soon as the save returns.
    let stagingURL = FileManager.default.temporaryDirectory
      .appendingPathComponent("tattva-backup-\(UUID().uuidString)")
    try data.write(to: stagingURL, options: [.atomic])
    defer {
      try? FileManager.default.removeItem(at: stagingURL)
    }

    // Saving over an existing record needs that record's change tag, so fetch it first and only
    // create a new one when none exists.
    let record: CKRecord
    do {
      record = try await database.record(for: recordID)
    } catch let error as CKError where error.code == .unknownItem {
      record = CKRecord(recordType: recordType, recordID: recordID)
    }

    record[blobField] = CKAsset(fileURL: stagingURL)
    _ = try await database.save(record)
  }

  /// Nil when no backup record exists.
  private static func download() async throws -> String? {
    let record: CKRecord
    do {
      record = try await database.record(for: recordID)
    } catch let error as CKError where error.code == .unknownItem {
      return nil
    }

    guard let asset = record[blobField] as? CKAsset,
      let fileURL = asset.fileURL,
      let data = try? Data(contentsOf: fileURL),
      let blob = String(data: data, encoding: .utf8),
      !blob.isEmpty
    else {
      throw TattvaCloudBackupFailure.corruptRecord
    }
    return blob
  }

  /// Succeeds when the record is already gone.
  private static func remove() async throws {
    do {
      _ = try await database.deleteRecord(withID: recordID)
    } catch let error as CKError where error.code == .unknownItem {
      return
    }
  }

  // MARK: - Errors

  private static func reject(_ promise: Promise, _ error: Error) {
    if let failure = error as? TattvaCloudBackupFailure {
      switch failure {
      case .invalidBlob:
        promise.reject("E_INVALID_BLOB", "The backup blob is empty.")
      case .corruptRecord:
        promise.reject("E_CLOUD_CORRUPT", "The iCloud backup record has no readable blob.")
      }
      return
    }

    guard let cloudError = error as? CKError else {
      promise.reject("E_CLOUD_FAILED", "The iCloud backup request failed.")
      return
    }

    let detail = "(CKError \(cloudError.code.rawValue))"
    switch cloudError.code {
    case .notAuthenticated:
      promise.reject("E_CLOUD_UNAVAILABLE", "No iCloud account is signed in on this device. \(detail)")
    case .networkUnavailable, .networkFailure, .serviceUnavailable, .requestRateLimited:
      promise.reject("E_CLOUD_NETWORK", "iCloud could not be reached. Try again later. \(detail)")
    case .quotaExceeded:
      promise.reject("E_CLOUD_QUOTA", "The iCloud storage quota is exceeded. \(detail)")
    default:
      promise.reject("E_CLOUD_FAILED", "The iCloud backup request failed. \(detail)")
    }
  }
}

private enum TattvaCloudBackupFailure: Error {
  case invalidBlob
  case corruptRecord
}
