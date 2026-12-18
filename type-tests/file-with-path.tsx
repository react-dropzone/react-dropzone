import type {FileWithPath} from "../src";
import Dropzone, {useDropzone} from "../src";

// Callbacks receive FileWithPath, so path/relativePath are readable without a cast.
export const fileWithPathCallbacks = (
  <Dropzone
    onDrop={(acceptedFiles: FileWithPath[]) => console.log(acceptedFiles.map(f => f.relativePath))}
    onDropAccepted={files => console.log(files.map(f => f.path))}
    validator={file => (file.relativePath?.startsWith("tmp/") ? {code: "tmp", message: "no tmp files"} : null)}
  >
    {({getRootProps}) => <div {...getRootProps()} />}
  </Dropzone>
);

export const HookFileWithPath = () => {
  const {getRootProps} = useDropzone({
    onDrop: acceptedFiles => console.log(acceptedFiles[0]?.path),
    validator: async (file: FileWithPath) => (file.path ? null : {code: "no-path", message: "missing path"})
  });
  return <div {...getRootProps()} />;
};

// Callbacks typed with plain File keep compiling.
const onDropFiles = (files: File[]) => console.log(files.length);
const validateFile = (file: File) => (file.size > 0 ? null : {code: "empty", message: "empty file"});
export const fileCallbacks = (
  <Dropzone onDrop={onDropFiles} onDropAccepted={onDropFiles} validator={validateFile}>
    {({getRootProps}) => <div {...getRootProps()} />}
  </Dropzone>
);

// Callbacks written against the previous generic signature keep compiling.
const genericOnDrop = <T extends File>(files: T[]) => console.log(files.length);
const genericValidator = <T extends File>(file: T) => (file.name ? null : {code: "no-name", message: "no name"});
export const genericCallbacks = (
  <Dropzone onDrop={genericOnDrop} validator={genericValidator}>
    {({getRootProps}) => <div {...getRootProps()} />}
  </Dropzone>
);

// A narrower custom file type is not guaranteed by the dropzone and is rejected.
type TaggedFile = FileWithPath & {tag: string};
const onDropTagged = (files: TaggedFile[]) => console.log(files[0]?.tag);
export const taggedCallback = (
  // @ts-expect-error onDrop does not promise more than FileWithPath
  <Dropzone onDrop={onDropTagged}>{({getRootProps}) => <div {...getRootProps()} />}</Dropzone>
);
