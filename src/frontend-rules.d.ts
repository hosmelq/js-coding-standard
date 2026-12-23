import type {definePlugin} from 'vite-plus/lint/plugins'

declare const frontend: ReturnType<typeof definePlugin>
export default frontend
