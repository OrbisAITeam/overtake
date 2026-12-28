// Load this script before the game's own entry script.
(function () {
    if (window.WeCardGame) return
    let api
    try {
        if (window.parent !== window && window.parent.WeCardLobby) {
            api = window.parent.WeCardLobby.connect(window)
        }
    } catch (error) {
        // The v1 host accepts only frames from the same origin.
    }
    if (!api) {
        const showMessage = () => { document.body.textContent = 'Please open this game from the lobby.' }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showMessage)
        else showMessage()
        return
    }
    Object.defineProperty(window, 'WeCardGame', { value: api })
})()
