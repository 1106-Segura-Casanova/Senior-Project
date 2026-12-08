// Purpose: pill buttons from the Figma library. 'variant' picks the color;
// pass 'to' to render a router link instead of a button.
import { Link } from "react-router-dom";

const VARIANTS = {
    gold: "btn--gold",
    outlineGold: "btn--outline-gold",
    accent: "btn--accent",
    card: "btn--card",
    ghost: "btn--ghost"
};

export default function Button({
    variant = "gold",
    block = false,
    to,
    className = "",
    children,
    ...rest
}) {
    const classes = ["btn", VARIANTS[variant] ?? VARIANTS.gold, block ? "btn--block" : "", className]
        .filter(Boolean)
        .join(" ");

    if (to){
        return (
            <Link className={classes} to={to} {...rest}>
                {children}
            </Link>
        );
    }

    return(
        <button type="button" className={classes} {...rest}>
            {children}
        </button>
    );
}
