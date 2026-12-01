/** Red mark beside the label of a field that must be filled in. */
export default function Star() {
    return (
        <span className="text-red-600" aria-hidden="true">
            {' '}
            *
        </span>
    );
}
