import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { Storage } from '@lib/constants/storageKeys'
import { createMMKVStorage } from '@lib/storage/mmkv'

export type CacheType = 'f16' | 'f32' | 'q8_0' | 'q4_0' | 'q4_1' | 'iq4_nl' | 'q5_0' | 'q5_1'
export const cacheTypeValues: CacheType[] = [
    'f16',
    'f32',
    'q8_0',
    'q5_1',
    'q5_0',
    'q4_1',
    'q4_0',
    'iq4_nl',
]

export type FlashAttnType = 'auto' | 'on' | 'off'
export const flashAttnValues: FlashAttnType[] = ['auto', 'on', 'off']

export type LocalConfig = {
    context_length: number
    threads: number
    gpu_layers: number
    batch: number
    ubatch: number
    ctx_shift: boolean
    devices: string[]
    flash_attn: FlashAttnType
    cache_type_k: CacheType
    cache_type_v: CacheType
    use_mmap: boolean
    use_mlock: boolean
    kv_unified: boolean
    swa_full: boolean
    no_extra_bufts: boolean
}
const defaultConfig: LocalConfig = {
    context_length: 4096,
    threads: 4,
    gpu_layers: 0,
    batch: 512,
    ubatch: 512,
    ctx_shift: true,
    flash_attn: 'auto',
    cache_type_k: 'f16',
    cache_type_v: 'f16',
    use_mmap: true,
    use_mlock: false,
    kv_unified: false,
    swa_full: false,
    no_extra_bufts: false,
    devices: [],
}

type LocalPreferences = {
    config: LocalConfig
    warnOnKVMismatch: boolean
    // Explicit onboarding choice or pre-upgrade last selection, before any recorded load.
    fallbackModelId?: number
    setConfig: (config: LocalConfig) => void
    setWarnOnKVMismatch: (enabled: boolean) => void
    setFallbackModelId: (id: number | undefined) => void
}

export const useLocalPreferences = create<LocalPreferences>()(
    persist(
        (set) => ({
            config: defaultConfig,
            warnOnKVMismatch: true,
            setConfig: (config) => set({ config }),
            setWarnOnKVMismatch: (warnOnKVMismatch) => set({ warnOnKVMismatch }),
            setFallbackModelId: (fallbackModelId) => set({ fallbackModelId }),
        }),
        {
            name: Storage.EngineData,
            storage: createMMKVStorage(),
            version: 5,
            migrate: (persisted: unknown) => {
                const previous = persisted as Partial<LocalPreferences> & {
                    lastModel?: { id: number }
                }
                return {
                    config: { ...defaultConfig, ...previous.config },
                    warnOnKVMismatch: previous.warnOnKVMismatch ?? true,
                    fallbackModelId: previous.fallbackModelId ?? previous.lastModel?.id,
                }
            },
            partialize: ({ config, warnOnKVMismatch, fallbackModelId }) => ({
                config,
                warnOnKVMismatch,
                fallbackModelId,
            }),
        }
    )
)
