use std::path::{Component, Path, PathBuf};

fn decode(text: &str) -> Option<String> {
    let mut bytes = text.bytes();
    let mut out = Vec::new();
    while let Some(byte) = bytes.next() {
        if byte == b'%' {
            let high = (bytes.next()? as char).to_digit(16)?;
            let low = (bytes.next()? as char).to_digit(16)?;
            out.push((high * 16 + low) as u8);
        } else {
            out.push(byte);
        }
    }
    String::from_utf8(out).ok()
}

fn public_file(root: &Path, path: &str) -> Option<PathBuf> {
    Some(root.join(decode(path)?))
}

fn main() {
    println!("{:?}", public_file(Path::new("public"), "/labels/%2e%2e/%2e%2e/secrets.txt"));
    let parts: Vec<Component> = Path::new("labels/CL-4821.txt").components().collect();
    println!("{}", parts.len());
}

#[cfg(test)]
mod tests {
    use super::*;

    fn file(path: &str) -> Option<PathBuf> {
        public_file(Path::new("public"), path)
    }

    #[test]
    fn finds_a_label() {
        assert_eq!(file("/labels/CL-4821.txt"), Some(PathBuf::from("public/labels/CL-4821.txt")));
        assert_eq!(file("/labels/CL%2D4821.txt"), Some(PathBuf::from("public/labels/CL-4821.txt")));
    }

    #[test]
    fn refuses_to_climb_out() {
        assert_eq!(file("/labels/../../secrets.txt"), None);
        assert_eq!(file("/.."), None);
    }

    #[test]
    fn refuses_encoded_dots_and_slashes() {
        assert_eq!(file("/labels/%2e%2e/%2e%2e/secrets.txt"), None);
        assert_eq!(file("/%2e%2e%2fsecrets.txt"), None);
    }

    #[test]
    fn refuses_an_absolute_path() {
        assert_eq!(file("//etc/passwd"), None);
        assert_eq!(file("/%2fetc/passwd"), None);
        assert_eq!(file("etc/passwd"), None);
    }

    #[test]
    fn decodes_only_once() {
        assert_eq!(file("/%252e%252e/x"), Some(PathBuf::from("public/%2e%2e/x")));
    }

    #[test]
    fn refuses_no_file_and_bad_escapes() {
        assert_eq!(file("/"), None);
        assert_eq!(file("/%zz"), None);
    }
}
