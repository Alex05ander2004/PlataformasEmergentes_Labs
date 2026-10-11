export default class StartableEvent {
    #_isReady: boolean
    #_onReady: (() => void)[]
    constructor() {
        this.#_isReady = false
        this.#_onReady = []
    }
 
    public setReady(): void {
        this.#_isReady = true
        for (const callback of this.#_onReady) {
            callback()
        }
    }
 
    public isReady(): boolean {
        return this.#_isReady
    }
 
    public onReady(callback: () => void): void {
        if (this.#_isReady) {
            callback()
        } else {
            this.#_onReady.push(callback)
        }
    }
}