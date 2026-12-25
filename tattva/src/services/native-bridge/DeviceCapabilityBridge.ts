import { requireOptionalNativeModule } from "expo";

import type { DeviceCapabilitySnapshot } from "../../core/motion/DeviceTierResolver.ts";

/** Native module `TattvaDevice`: one cheap synchronous-style read of hardware and accessibility state. */
export interface DeviceNativeModule {
  getCapabilitySnapshot(): Promise<DeviceCapabilitySnapshot>;
}

export const DeviceCapabilityBridge: DeviceNativeModule | null =
  requireOptionalNativeModule<DeviceNativeModule>("TattvaDevice");
