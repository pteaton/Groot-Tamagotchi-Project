const IMAGES = {
    baby: 'image-folder/babyGroot-levels-1-4.jpg',
    teen: 'image-folder/teenage-Groot-levels-5-8.jpg',
    adult: 'image-folder/groot%20levels-9-10.png'
}

const PROMPT_AT = 4
const DEATH_AT = 10

// Level = age + 1, matching the image filenames. Highest stage first.
const STAGES = [
    { level: 9, image: IMAGES.adult },
    { level: 5, image: IMAGES.teen },
    { level: 1, image: IMAGES.baby }
]

// Order of the <li> elements in #grootStatus
const STATS = ['hunger', 'sleepiness', 'boredom', 'age']

class Tamagotchi {
    constructor(name) {
        this.name = name
        this.hunger = 0
        this.sleepiness = 0
        this.boredom = 0
        this.age = 0
    }
}

const lightSwitch = document.querySelector('.switch')
const zone = document.querySelector('.tamagotchiZone')

// Always-visible controls and instructions
const controls = document.createElement('div')
Object.assign(controls.style, {
    textAlign: 'center',
    backgroundColor: 'white',
    padding: '8pt',
    margin: '8pt'
})

function makeButton(text, onClick) {
    const button = document.createElement('button')
    button.innerText = text
    button.disabled = true
    Object.assign(button.style, { fontSize: '14pt', margin: '4pt', padding: '6pt 12pt' })
    button.addEventListener('click', onClick)
    controls.appendChild(button)
    return button
}

const feedButton = makeButton('Feed', () => game.reset('hunger'))
const playButton = makeButton('Play', () => game.reset('boredom'))
const lightButton = makeButton('Lights off', () => game.toggleLights())

const help = document.createElement('p')
help.innerText = 'Feed resets hunger. Play resets boredom. Lights off lets your friend sleep, then turn them back on to continue. Any stat at 10 is fatal.'
controls.appendChild(help)
zone.parentNode.insertBefore(controls, zone)

const game = {
    tama: null,
    counter: 0,
    timer: null,
    isDark: false,
    isOver: false,

    create(name) {
        this.tama = new Tamagotchi(name)

        const pet = document.createElement('img')
        pet.id = 'pet'
        pet.src = IMAGES.baby
        pet.alt = name
        pet.style.height = '120pt'

        const label = document.createElement('h1')
        label.innerText = name
        label.style.color = 'white'

        zone.append(pet, label)
        Object.assign(zone.style, {
            padding: '1%',
            margin: '30pt auto',
            border: '5px solid white',
            backgroundColor: 'limegreen'
        })

        this.updateControls()
        this.startTimer()
    },

    updateControls() {
        const inactive = !this.tama || this.isOver
        feedButton.disabled = inactive || this.isDark
        playButton.disabled = inactive || this.isDark
        lightButton.disabled = inactive
        lightButton.innerText = this.isDark ? 'Lights on' : 'Lights off'
    },

    startTimer() {
        clearInterval(this.timer)
        document.getElementById('timer').innerText = this.counter
        this.timer = setInterval(() => this.tick(), 1000)
    },

    tick() {
        this.counter += 1
        document.getElementById('timer').innerText = this.counter

        this.change('sleepiness', 1)
        if (this.counter % 5 === 0) {
            this.change('hunger', 2)
            this.change('boredom', 2)
        }

        this.showPrompts()
        this.checkDeath()
    },

    change(stat, amount) {
        this.tama[stat] += amount
        this.render(stat)
    },

    reset(stat) {
        this.tama[stat] = 0
        this.render(stat)
        this.removePrompt(stat)
    },

    render(stat) {
        const item = document.querySelectorAll('#grootStatus li')[STATS.indexOf(stat)]
        const label = stat[0].toUpperCase() + stat.slice(1)
        item.innerText = `${label} = ${this.tama[stat]}`
    },

    showPrompts() {
        const { name, hunger, boredom, sleepiness } = this.tama
        if (hunger >= PROMPT_AT) {
            this.addPrompt('hunger', `${name} is getting very hungry! Press Feed.`)
        }
        if (boredom >= PROMPT_AT) {
            this.addPrompt('boredom', `${name} is getting bored! Press Play.`)
        }
        if (sleepiness >= PROMPT_AT) {
            this.addPrompt('sleepiness', `${name} is getting sleepy! Press Lights off.`)
        }
    },

    // One prompt per stat
    addPrompt(stat, message) {
        if (document.getElementById(`${stat}Prompt`)) return

        const prompt = document.createElement('div')
        prompt.id = `${stat}Prompt`
        prompt.className = 'buttonSpan'
        prompt.innerText = message
        prompt.style.backgroundColor = 'white'
        controls.appendChild(prompt)
    },

    removePrompt(stat) {
        const prompt = document.getElementById(`${stat}Prompt`)
        if (prompt) prompt.remove()
    },

    toggleLights() {
        if (!this.tama || this.isOver) return
        if (this.isDark) {
            this.wake()
        } else {
            this.sleep()
        }
    },

    sleep() {
        this.isDark = true
        clearInterval(this.timer)
        document.body.style.backgroundColor = 'black'
        this.updateControls()

        // Groot only ages if he actually needed the sleep
        if (this.tama.sleepiness >= PROMPT_AT) {
            this.change('age', 1)
            this.reset('sleepiness')
        }
        this.removePrompt('hunger')
        this.removePrompt('boredom')
    },

    wake() {
        this.isDark = false
        document.body.style.backgroundColor = ''
        this.updateControls()
        this.showPrompts()
        this.startTimer()

        this.offerEvolution()
    },

    offerEvolution() {
        const pet = document.getElementById('pet')
        const { image } = STAGES.find(stage => this.tama.age + 1 >= stage.level)
        if (pet.getAttribute('src') === image || document.querySelector('.evoContainer')) return

        const box = document.createElement('div')
        box.className = 'evoContainer'
        box.innerText = `${this.tama.name} is evolving`

        const button = document.createElement('button')
        button.innerText = 'Continue'
        button.addEventListener('click', () => {
            pet.src = image
            box.remove()
        })

        box.appendChild(button)
        document.body.appendChild(box)
    },

    checkDeath() {
        const { name, age, hunger, boredom, sleepiness } = this.tama
        let cause = null
        if (hunger >= DEATH_AT) cause = 'has died of starvation'
        else if (boredom >= DEATH_AT) cause = 'has died of neglect'
        else if (sleepiness >= DEATH_AT) cause = 'died of sleep deprivation'
        if (cause) this.death(`${name} ${cause}. ${name} lived to a staggering age of ${age}`)
    },

    death(message) {
        this.isOver = true
        this.updateControls()
        clearInterval(this.timer)
        document.querySelectorAll('.buttonSpan, .evoContainer').forEach(el => el.remove())
        document.getElementById('grootStatus').remove()

        const pet = document.getElementById('pet')
        pet.style.filter = 'grayscale(100%)'

        const heading = document.createElement('h1')
        heading.className = 'deathMessage'
        heading.innerText = message

        const restart = document.createElement('button')
        restart.innerText = 'Play again'
        restart.addEventListener('click', () => location.reload())

        document.querySelector('.scoreArena').append(heading, restart)
    }
}

// The Lights button replaces the old clickable image
lightSwitch.hidden = true

document.querySelector('.form').addEventListener('submit', (event) => {
    event.preventDefault()
    const input = document.getElementById('name')
    const name = input.value.trim()
    if (!name || game.tama) return
    input.value = ''
    game.create(name)
})
