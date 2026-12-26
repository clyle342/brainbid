interface Props {
    onPlay: () => void;
}

export function Welcome({onPlay}: Props) {
    return (
        <div className="welcome">
            <img src="/icon-512.png" alt="" width='220' height='220' />
            <h1>BrainBid</h1>
            <p>Outsmart. Outbid. Outlast!</p>
            <button className="start" onClick={onPlay}>
                Play
            </button>
        </div>
    )
}