export default function Block(props){
    return(
        <article>
            <div className="card-wrapper">
                <div className="front">
                    <img src={props.imgUrl} />
                    <div className="content">
                        <h2>{props.title}</h2>
                        <p>{props.releaseDate}</p>
                    </div>
                </div>
                <div className="back" style={{backgroundImage: 'url('+props.backdrop+')'}}>
                    <p>{props.overview}</p>
                </div>
            </div>
        </article>
    )
}